using System.Diagnostics;
using Microsoft.Extensions.Options;
using Wordsmith.Options;
using Wordsmith.Services.Grammar;
using Xunit;

namespace Wordsmith.Tests;

public class GrammarScanRateLimiterTests
{
    [Fact]
    public async Task WaitAsync_SecondCallWithinInterval_IsDelayed()
    {
        var options = Microsoft.Extensions.Options.Options.Create(new GrammarProviderOptions { ScanRequestIntervalMs = 150 });
        var limiter = new GrammarScanRateLimiter(options);

        var stopwatch = Stopwatch.StartNew();
        await limiter.WaitAsync();
        await limiter.WaitAsync();
        stopwatch.Stop();

        Assert.True(stopwatch.ElapsedMilliseconds >= 100, $"Expected at least ~150ms between calls, got {stopwatch.ElapsedMilliseconds}ms");
    }

    [Fact]
    public async Task WaitAsync_IntervalZero_DoesNotDelay()
    {
        var options = Microsoft.Extensions.Options.Options.Create(new GrammarProviderOptions { ScanRequestIntervalMs = 0 });
        var limiter = new GrammarScanRateLimiter(options);

        var stopwatch = Stopwatch.StartNew();
        await limiter.WaitAsync();
        await limiter.WaitAsync();
        await limiter.WaitAsync();
        stopwatch.Stop();

        Assert.True(stopwatch.ElapsedMilliseconds < 100, $"Expected no delay, got {stopwatch.ElapsedMilliseconds}ms");
    }
}
