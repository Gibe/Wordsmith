using Wordsmith.Services;
using Xunit;

namespace Wordsmith.Tests;

public class ScanProgressTrackerTests
{
    [Fact]
    public void UnknownScan_IsReportedAsUnknown()
    {
        var tracker = new ScanProgressTracker();

        Assert.Equal("unknown", tracker.Get(Guid.NewGuid()).State);
    }

    [Fact]
    public void ABegunScan_IsStartingUntilTheFirstReport()
    {
        var tracker = new ScanProgressTracker();
        var id = Guid.NewGuid();

        tracker.Begin(id);

        var snapshot = tracker.Get(id);
        Assert.Equal("starting", snapshot.State);
        Assert.Equal(0, snapshot.Total);
    }

    [Fact]
    public void Reports_ShowAsRunningWithCounts()
    {
        var tracker = new ScanProgressTracker();
        var id = Guid.NewGuid();
        var progress = tracker.Begin(id);

        progress.Report(new ScanProgress(0, 8));
        progress.Report(new ScanProgress(3, 8));

        var snapshot = tracker.Get(id);
        Assert.Equal("running", snapshot.State);
        Assert.Equal(3, snapshot.Completed);
        Assert.Equal(8, snapshot.Total);
    }

    [Fact]
    public void ReportsArrivingOutOfOrder_NeverMoveProgressBackwards()
    {
        var tracker = new ScanProgressTracker();
        var id = Guid.NewGuid();
        var progress = tracker.Begin(id);

        progress.Report(new ScanProgress(5, 8));
        progress.Report(new ScanProgress(4, 8));

        Assert.Equal(5, tracker.Get(id).Completed);
    }

    [Fact]
    public void ACompletedScan_IsReportedAsComplete()
    {
        var tracker = new ScanProgressTracker();
        var id = Guid.NewGuid();
        tracker.Begin(id).Report(new ScanProgress(8, 8));

        tracker.Complete(id);

        Assert.Equal("complete", tracker.Get(id).State);
    }

    [Fact]
    public void Scans_AreTrackedIndependently()
    {
        var tracker = new ScanProgressTracker();
        var first = Guid.NewGuid();
        var second = Guid.NewGuid();

        tracker.Begin(first).Report(new ScanProgress(2, 4));
        tracker.Begin(second).Report(new ScanProgress(1, 9));

        Assert.Equal(2, tracker.Get(first).Completed);
        Assert.Equal(9, tracker.Get(second).Total);
    }

    [Fact]
    public void OldScans_AreForgottenWhenANewOneBegins()
    {
        DateTime now = new(2026, 10, 26, 12, 0, 0, DateTimeKind.Utc);
        var tracker = new ScanProgressTracker(() => now);
        var old = Guid.NewGuid();
        tracker.Begin(old).Report(new ScanProgress(1, 2));

        now = now.AddHours(1);
        tracker.Begin(Guid.NewGuid());

        Assert.Equal("unknown", tracker.Get(old).State);
    }
}
