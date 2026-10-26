using System.Collections.Concurrent;
using Wordsmith.Models;

namespace Wordsmith.Services;

/// <summary>How far a scan has got: <paramref name="Completed"/> of <paramref name="Total"/> text fields checked.</summary>
public sealed record ScanProgress(int Completed, int Total);

/// <summary>
/// Remembers how far each running site scan has got, so the backoffice can show "Checking 3 of 8
/// fields" while the scan request is still in flight. The browser starts a scan with an id it made up
/// and polls for progress using the same id.
/// </summary>
/// <remarks>
/// Progress is held in memory on the server that is running the scan. On a load-balanced site a poll
/// can land on a different server and find nothing; it then reports "unknown", and the UI falls back
/// to a plain "scanning" message. The scan itself is unaffected.
/// </remarks>
public interface IScanProgressTracker
{
    /// <summary>Starts tracking a scan and returns the sink the scan should report to.</summary>
    IProgress<ScanProgress> Begin(Guid scanId);

    /// <summary>Marks a scan as finished (successfully or not).</summary>
    void Complete(Guid scanId);

    ScanProgressDto Get(Guid scanId);
}

public sealed class ScanProgressTracker : IScanProgressTracker
{
    internal const string StateUnknown = "unknown";
    internal const string StateStarting = "starting";
    internal const string StateRunning = "running";
    internal const string StateComplete = "complete";

    private static readonly TimeSpan Retention = TimeSpan.FromMinutes(30);

    private readonly ConcurrentDictionary<Guid, Entry> _entries = new();
    private readonly Func<DateTime> _utcNow;

    public ScanProgressTracker(Func<DateTime>? utcNow = null)
    {
        _utcNow = utcNow ?? (() => DateTime.UtcNow);
    }

    public IProgress<ScanProgress> Begin(Guid scanId)
    {
        Prune();

        Entry entry = new(_utcNow);
        _entries[scanId] = entry;
        return entry;
    }

    public void Complete(Guid scanId)
    {
        if (_entries.TryGetValue(scanId, out Entry? entry))
        {
            entry.MarkComplete(_utcNow());
        }
    }

    public ScanProgressDto Get(Guid scanId)
        => _entries.TryGetValue(scanId, out Entry? entry)
            ? entry.Snapshot()
            : new ScanProgressDto { State = StateUnknown };

    /// <summary>Forgets scans nobody has asked about for a while, so abandoned ones don't pile up.</summary>
    private void Prune()
    {
        DateTime cutoff = _utcNow() - Retention;
        foreach ((Guid id, Entry entry) in _entries)
        {
            if (entry.LastUpdatedUtc < cutoff)
            {
                _entries.TryRemove(id, out _);
            }
        }
    }

    private sealed class Entry : IProgress<ScanProgress>
    {
        private readonly object _lock = new();
        private int _completed;
        private int _total;
        private bool _isComplete;

        private readonly Func<DateTime> _utcNow;

        public Entry(Func<DateTime> utcNow)
        {
            _utcNow = utcNow;
            LastUpdatedUtc = utcNow();
        }

        public DateTime LastUpdatedUtc { get; private set; }

        // Parallel checks finish in any order, so reports can arrive out of order; never go backwards.
        public void Report(ScanProgress value)
        {
            lock (_lock)
            {
                _total = Math.Max(_total, value.Total);
                _completed = Math.Max(_completed, value.Completed);
                LastUpdatedUtc = _utcNow();
            }
        }

        public void MarkComplete(DateTime nowUtc)
        {
            lock (_lock)
            {
                _isComplete = true;
                LastUpdatedUtc = nowUtc;
            }
        }

        public ScanProgressDto Snapshot()
        {
            lock (_lock)
            {
                return new ScanProgressDto
                {
                    State = _isComplete ? StateComplete : _total > 0 ? StateRunning : StateStarting,
                    Completed = _completed,
                    Total = _total
                };
            }
        }
    }
}
