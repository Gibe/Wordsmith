using Microsoft.Extensions.Options;
using Wordsmith.Options;

namespace Wordsmith.Services.Grammar;

/// <summary>
/// Throttles calls to the configured grammar provider during a bulk content scan, so a scan
/// with many text properties doesn't fire requests back-to-back and exceed the provider's
/// (often free-tier) rate limits. Not used for the single, interactive editor-check call -
/// only for <see cref="IContentScanService"/> scans, which can make many calls in quick
/// succession. Safe for concurrent use; waits are serialized via a semaphore.
/// </summary>
public interface IGrammarScanRateLimiter
{
    Task WaitAsync(CancellationToken ct = default);
}

public sealed class GrammarScanRateLimiter : IGrammarScanRateLimiter
{
    private readonly SemaphoreSlim _gate = new(1, 1);
    private readonly IOptions<GrammarProviderOptions> _options;
    private DateTime _lastCallUtc = DateTime.MinValue;

    public GrammarScanRateLimiter(IOptions<GrammarProviderOptions> options)
    {
        _options = options;
    }

    public async Task WaitAsync(CancellationToken ct = default)
    {
        int intervalMs = Math.Max(0, _options.Value.ScanRequestIntervalMs);
        if (intervalMs == 0)
        {
            return;
        }

        await _gate.WaitAsync(ct);
        try
        {
            TimeSpan elapsed = DateTime.UtcNow - _lastCallUtc;
            TimeSpan remaining = TimeSpan.FromMilliseconds(intervalMs) - elapsed;
            if (remaining > TimeSpan.Zero)
            {
                await Task.Delay(remaining, ct);
            }

            _lastCallUtc = DateTime.UtcNow;
        }
        finally
        {
            _gate.Release();
        }
    }
}
