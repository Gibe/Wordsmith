using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Persistence.Querying;
using Umbraco.Cms.Core.Routing;
using Umbraco.Cms.Core.Services;
using Wordsmith.Models;
using Wordsmith.Options;
using Wordsmith.Services;
using Wordsmith.Services.Grammar;
using Wordsmith.Services.Spelling;
using Xunit;

namespace Wordsmith.Tests;

public class ContentScanServiceTests
{
    private delegate Task<IReadOnlyList<GrammarIssueDto>> CheckHandler(string text, CancellationToken cancellationToken);

    private sealed class FakeGrammarClient(CheckHandler handler) : IGrammarCheckClient
    {
        public Task<IReadOnlyList<GrammarIssueDto>> CheckAsync(string text, string language, CancellationToken ct = default)
            => handler(text, ct);
    }

    private sealed class RecordingProgress : IProgress<ScanProgress>
    {
        private readonly object _lock = new();

        public List<ScanProgress> Reports { get; } = [];

        public void Report(ScanProgress value)
        {
            lock (_lock)
            {
                Reports.Add(value);
            }
        }
    }

    private static GrammarIssueDto Issue(string text) => new()
    {
        PropertyAlias = "field",
        IssueType = "grammar",
        Source = "Umbraco.AI",
        Message = $"Issue with {text}",
        OriginalText = text,
        Suggestions = ["fix"],
        Offset = 0,
        Length = text.Length
    };

    private static Task<IReadOnlyList<GrammarIssueDto>> Result(params GrammarIssueDto[] issues)
        => Task.FromResult<IReadOnlyList<GrammarIssueDto>>(issues);

    /// <summary>A scanner over one page whose text fields are <paramref name="fieldTexts"/> (one property each).</summary>
    private static ContentScanService CreateService(
        CheckHandler grammar,
        string[] fieldTexts,
        GrammarOptions? options = null,
        ISpellCheckService? spelling = null,
        bool grammarConfigured = true,
        Func<Task<bool>>? availabilityLookup = null)
    {
        var properties = new List<IProperty>();
        var extractor = new Mock<ITextPropertyExtractor>();
        foreach (string text in fieldTexts)
        {
            var property = new Mock<IProperty>();
            property.SetupGet(p => p.Alias).Returns($"field-{text}");
            properties.Add(property.Object);
            extractor
                .Setup(e => e.ExtractAll(property.Object))
                .Returns([new ExtractedTextProperty($"field-{text}", "Umbraco.TextBox", text, text, $"field-{text}")]);
        }

        var propertyCollection = new Mock<IPropertyCollection>();
        propertyCollection.Setup(c => c.GetEnumerator()).Returns(() => properties.GetEnumerator());

        var contentType = new Mock<ISimpleContentType>();
        contentType.SetupGet(t => t.Alias).Returns("page");

        var page = new Mock<IContent>();
        page.SetupGet(p => p.Id).Returns(1057);
        page.SetupGet(p => p.Key).Returns(Guid.NewGuid());
        page.SetupGet(p => p.Name).Returns("About Us");
        page.SetupGet(p => p.Properties).Returns(propertyCollection.Object);
        page.SetupGet(p => p.ContentType).Returns(contentType.Object);

        var contentService = new Mock<IContentService>();
        contentService.Setup(s => s.GetRootContent()).Returns([page.Object]);
        long total = 0;
#pragma warning disable CS0618 // The scanner uses the same overload.
        contentService
            .Setup(s => s.GetPagedChildren(It.IsAny<int>(), It.IsAny<long>(), It.IsAny<int>(), out total, It.IsAny<IQuery<IContent>?>(), It.IsAny<Ordering?>()))
            .Returns([]);
#pragma warning restore CS0618

        var rateLimiter = new Mock<IGrammarScanRateLimiter>();
        rateLimiter.Setup(r => r.WaitAsync(It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);

        var availability = new Mock<IGrammarAvailability>();
        availability
            .Setup(a => a.IsConfiguredAsync(It.IsAny<CancellationToken>()))
            .Returns(availabilityLookup ?? (() => Task.FromResult(grammarConfigured)));

        return new ContentScanService(
            contentService.Object,
            extractor.Object,
            spelling ?? new Mock<ISpellCheckService>().Object,
            new Mock<IIgnoredWordStore>().Object,
            new FakeGrammarClient(grammar),
            availability.Object,
            rateLimiter.Object,
            Microsoft.Extensions.Options.Options.Create(options ?? new GrammarOptions()),
            new Mock<IPublishedUrlProvider>().Object,
            NullLogger<ContentScanService>.Instance);
    }

    private static GrammarProviderException Busy() => new("Umbraco.AI", "The AI provider is busy.", isTransient: true);

    [Fact]
    public async Task ABusyProvider_IsRetriedAndTheFieldIsStillChecked()
    {
        int calls = 0;
        var service = CreateService(
            (text, ct) => ++calls < 3 ? throw Busy() : Result(Issue("teh")),
            ["a"],
            new GrammarOptions { ScanRetryAttempts = 2, ScanRetryDelaySeconds = 0 });

        ScanResultDto result = await service.ScanAsync();

        Assert.Equal(3, calls);
        Assert.Empty(result.Warnings);
        Assert.Equal(1, result.TotalIssues);
    }

    [Fact]
    public async Task ABusyProvider_GivesUpAfterTheConfiguredRetriesAndWarns()
    {
        int calls = 0;
        var service = CreateService(
            (text, ct) => { calls++; throw Busy(); },
            ["a"],
            new GrammarOptions { ScanRetryAttempts = 2, ScanRetryDelaySeconds = 0 });

        ScanResultDto result = await service.ScanAsync();

        Assert.Equal(3, calls);
        Assert.Contains("The AI provider is busy.", Assert.Single(result.Warnings));
    }

    [Fact]
    public async Task AFailureThatIsNotTemporary_IsNotRetried()
    {
        int calls = 0;
        var service = CreateService(
            (text, ct) => { calls++; throw new GrammarProviderException("Umbraco.AI", "Bad key."); },
            ["a"],
            new GrammarOptions { ScanRetryAttempts = 2, ScanRetryDelaySeconds = 0 });

        ScanResultDto result = await service.ScanAsync();

        Assert.Equal(1, calls);
        Assert.Single(result.Warnings);
    }

    [Fact]
    public async Task WithRetriesSwitchedOff_ABusyProviderIsTriedOnce()
    {
        int calls = 0;
        var service = CreateService(
            (text, ct) => { calls++; throw Busy(); },
            ["a"],
            new GrammarOptions { ScanRetryAttempts = 0 });

        await service.ScanAsync();

        Assert.Equal(1, calls);
    }

    [Fact]
    public async Task GrammarChecks_RunConcurrentlyUpToTheConfiguredLimit()
    {
        int running = 0;
        int peak = 0;
        var service = CreateService(
            async (text, ct) =>
            {
                int now = Interlocked.Increment(ref running);
                int seen;
                while ((seen = Volatile.Read(ref peak)) < now && Interlocked.CompareExchange(ref peak, now, seen) != seen)
                {
                }

                await Task.Delay(150, ct);
                Interlocked.Decrement(ref running);
                return await Result();
            },
            ["a", "b", "c", "d", "e", "f"],
            new GrammarOptions { ScanMaxConcurrency = 3 });

        await service.ScanAsync();

        Assert.Equal(3, peak);
    }

    [Fact]
    public async Task MaxConcurrencyOfOne_RunsStrictlyOneAtATime()
    {
        int running = 0;
        int peak = 0;
        var service = CreateService(
            async (text, ct) =>
            {
                int now = Interlocked.Increment(ref running);
                int seen;
                while ((seen = Volatile.Read(ref peak)) < now && Interlocked.CompareExchange(ref peak, now, seen) != seen)
                {
                }

                await Task.Delay(40, ct);
                Interlocked.Decrement(ref running);
                return await Result();
            },
            ["a", "b", "c"],
            new GrammarOptions { ScanMaxConcurrency = 1 });

        await service.ScanAsync();

        Assert.Equal(1, peak);
    }

    [Fact]
    public async Task Results_StayInContentOrder_WhateverOrderTheChecksFinishIn()
    {
        // The first field's check is the slowest, so the checks finish in reverse order.
        var service = CreateService(
            async (text, ct) =>
            {
                await Task.Delay(text == "first" ? 200 : text == "second" ? 100 : 10, ct);
                return await Result(Issue(text));
            },
            ["first", "second", "third"],
            new GrammarOptions { ScanMaxConcurrency = 3 });

        ScanResultDto result = await service.ScanAsync();

        PageScanResultDto page = Assert.Single(result.Pages);
        Assert.Equal(["first", "second", "third"], page.Issues.Select(issue => issue.OriginalText));
        Assert.Equal(3, result.PropertiesChecked);
        Assert.Equal(1, result.NodesScanned);
    }

    [Fact]
    public async Task ASlowGrammarCall_TimesOutWithAWarning_AndTheOtherFieldsStillComplete()
    {
        var service = CreateService(
            async (text, ct) =>
            {
                if (text == "hangs")
                {
                    await Task.Delay(Timeout.Infinite, ct);
                }

                return await Result(Issue(text));
            },
            ["hangs", "fine"],
            new GrammarOptions { ScanRequestTimeoutSeconds = 1 });

        ScanResultDto result = await service.ScanAsync();

        Assert.Contains(result.Warnings, w => w.Contains("field-hangs") && w.Contains("within 1 seconds"));
        PageScanResultDto page = Assert.Single(result.Pages);
        Assert.Equal(["fine"], page.Issues.Select(issue => issue.OriginalText));
    }

    [Fact]
    public async Task ATimeoutWrappedInAnotherExceptionType_IsStillReportedAsATimeout()
    {
        // A provider's HTTP client can surface our timeout as its own exception type (Google's does).
        var service = CreateService(
            async (text, ct) =>
            {
                try
                {
                    await Task.Delay(Timeout.Infinite, ct);
                }
                catch (OperationCanceledException exception)
                {
                    throw new InvalidOperationException("Couldn't reach the AI service.", exception);
                }

                return await Result();
            },
            ["hangs"],
            new GrammarOptions { ScanRequestTimeoutSeconds = 1 });

        ScanResultDto result = await service.ScanAsync();

        Assert.Contains(result.Warnings, w => w.Contains("within 1 seconds"));
    }

    [Fact]
    public async Task WithoutAnAiProfile_GrammarIsNotAttempted_AndThereIsNoWarning()
    {
        int calls = 0;
        var spelling = new Mock<ISpellCheckService>();
        spelling
            .Setup(s => s.Check("teh", null))
            .Returns([new SpellingIssue(0, 3, "teh", ["the"])]);
        var service = CreateService(
            (text, ct) =>
            {
                calls++;
                return Result();
            },
            ["teh"],
            spelling: spelling.Object,
            grammarConfigured: false);

        ScanResultDto result = await service.ScanAsync();

        Assert.Equal(0, calls);
        Assert.Empty(result.Warnings);
        Assert.Empty(result.IncompleteNodeIds);
        Assert.Equal(1, result.PropertiesChecked);
        PageScanResultDto page = Assert.Single(result.Pages);
        Assert.Equal("Hunspell", Assert.Single(page.Issues).Source);
    }

    [Fact]
    public async Task IfTheProfileLookupFails_GrammarIsStillAttempted_AndSpellingResultsAreKept()
    {
        int calls = 0;
        var spelling = new Mock<ISpellCheckService>();
        spelling
            .Setup(s => s.Check("teh", null))
            .Returns([new SpellingIssue(0, 3, "teh", ["the"])]);
        var service = CreateService(
            (text, ct) =>
            {
                calls++;
                return Result();
            },
            ["teh"],
            spelling: spelling.Object,
            availabilityLookup: () => throw new InvalidOperationException("lookup failed"));

        ScanResultDto result = await service.ScanAsync();

        Assert.Equal(1, calls);
        PageScanResultDto page = Assert.Single(result.Pages);
        Assert.Equal("Hunspell", Assert.Single(page.Issues).Source);
    }

    [Fact]
    public async Task IfTheProfileLookupFails_AndGrammarFailsToo_TheFieldIsWarnedAboutAndMarkedIncomplete()
    {
        var service = CreateService(
            (text, ct) => throw new InvalidOperationException("boom"),
            ["teh"],
            availabilityLookup: () => throw new InvalidOperationException("lookup failed"));

        ScanResultDto result = await service.ScanAsync();

        Assert.Contains(result.Warnings, w => w.Contains("Skipped grammar check") && w.Contains("boom"));
        Assert.Single(result.IncompleteNodeIds);
    }

    [Fact]
    public async Task CancellingTheScan_DuringTheProfileLookup_StopsItRatherThanFallingBack()
    {
        using var cancellation = new CancellationTokenSource();
        int calls = 0;
        var service = CreateService(
            (text, ct) =>
            {
                calls++;
                return Result();
            },
            ["teh"],
            availabilityLookup: async () =>
            {
                await cancellation.CancelAsync();
                throw new InvalidOperationException("lookup failed");
            });

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => service.ScanAsync(cancellationToken: cancellation.Token));
        Assert.Equal(0, calls);
    }

    [Fact]
    public async Task WithoutAnAiProfile_ProgressIsReportedAsNothingToCheck()
    {
        var progress = new RecordingProgress();
        var service = CreateService((text, ct) => Result(), ["a", "b"], grammarConfigured: false);

        await service.ScanAsync(progress);

        Assert.All(progress.Reports, report => Assert.Equal(new ScanProgress(0, 0), report));
    }

    [Fact]
    public async Task AProviderError_BecomesAWarning_AndSpellingResultsAreKept()
    {
        var spelling = new Mock<ISpellCheckService>();
        spelling
            .Setup(s => s.Check("teh", null))
            .Returns([new SpellingIssue(0, 3, "teh", ["the"])]);
        var service = CreateService(
            (text, ct) => throw new InvalidOperationException("boom"),
            ["teh"],
            spelling: spelling.Object);

        ScanResultDto result = await service.ScanAsync();

        Assert.Contains(result.Warnings, w => w.Contains("Skipped grammar check for About Us (1057)/field-teh: boom"));
        PageScanResultDto page = Assert.Single(result.Pages);
        Assert.Equal("Hunspell", Assert.Single(page.Issues).Source);
    }

    [Fact]
    public async Task CancellingTheScan_StopsIt_RatherThanBecomingAWarning()
    {
        using var cancellation = new CancellationTokenSource(TimeSpan.FromMilliseconds(150));
        var service = CreateService(
            async (text, ct) =>
            {
                await Task.Delay(Timeout.Infinite, ct);
                return await Result();
            },
            ["a", "b"]);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => service.ScanAsync(progress: null, cancellation.Token));
    }

    [Fact]
    public async Task ReportsHowManyFieldsHaveBeenChecked()
    {
        var progress = new RecordingProgress();
        var service = CreateService(
            async (text, ct) =>
            {
                await Task.Delay(20, ct);
                return await Result();
            },
            ["a", "b", "c", "d"]);

        await service.ScanAsync(progress);

        Assert.Equal(new ScanProgress(0, 4), progress.Reports.First());
        // Checks finish in any order, so the last report to arrive isn't necessarily the highest.
        Assert.Equal(4, progress.Reports.Max(report => report.Completed));
        Assert.Equal([0, 1, 2, 3, 4], progress.Reports.Select(report => report.Completed).Order());
        Assert.All(progress.Reports, report => Assert.Equal(4, report.Total));
    }

    [Fact]
    public async Task GrammarIssues_AreRecordedAgainstTheFieldTheyWereFoundIn()
    {
        // A provider doesn't know which field it was handed, so it leaves the alias blank.
        var service = CreateService(
            async (text, ct) => await Result(new GrammarIssueDto
            {
                PropertyAlias = string.Empty,
                IssueType = "grammar",
                Source = "Umbraco.AI",
                Message = "Subject-verb agreement",
                OriginalText = "is",
                Suggestions = ["are"],
                Offset = 0,
                Length = 2
            }),
            ["body"]);

        ScanResultDto result = await service.ScanAsync();

        GrammarIssueDto issue = Assert.Single(Assert.Single(result.Pages).Issues);
        Assert.Equal("field-body", issue.PropertyAlias);
        Assert.Equal("Subject-verb agreement", issue.Message);
        Assert.Equal(["are"], issue.Suggestions);
    }

    [Fact]
    public async Task SpellingIssues_RecordWhichOccurrenceOfTheWordTheyAre()
    {
        //                  0         1
        //                  0123456789012345678
        const string text = "teh cat and teh dog";
        var spelling = new Mock<ISpellCheckService>();
        spelling
            .Setup(s => s.Check(text, null))
            .Returns([new SpellingIssue(0, 3, "teh", ["the"]), new SpellingIssue(12, 3, "teh", ["the"])]);
        var service = CreateService((_, _) => Result(), [text], spelling: spelling.Object);

        ScanResultDto result = await service.ScanAsync();

        List<GrammarIssueDto> issues = Assert.Single(result.Pages).Issues.OrderBy(i => i.Offset).ToList();
        Assert.Equal([0, 1], issues.Select(i => i.OccurrenceIndex));
    }

    [Fact]
    public async Task GrammarIssues_RecordTheOccurrence_OrNullWhenTheProvidersOffsetIsWrong()
    {
        //                  0         1
        //                  0123456789012345
        const string text = "it is what it is";
        GrammarIssueDto At(int offset) => new()
        {
            PropertyAlias = string.Empty,
            IssueType = "grammar",
            Source = "Umbraco.AI",
            Message = $"issue at {offset}",
            OriginalText = "is",
            Suggestions = ["are"],
            Offset = offset,
            Length = 2
        };
        // One issue whose offset is right (the second "is") and one whose offset points at the wrong text.
        var service = CreateService((_, _) => Result(At(14), At(0)), [text]);

        ScanResultDto result = await service.ScanAsync();

        IReadOnlyList<GrammarIssueDto> issues = Assert.Single(result.Pages).Issues;
        Assert.Equal(1, issues.Single(i => i.Offset == 14).OccurrenceIndex);
        Assert.Null(issues.Single(i => i.Offset == 0).OccurrenceIndex);
    }
}
