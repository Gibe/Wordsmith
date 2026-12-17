using Microsoft.Extensions.Logging.Abstractions;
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

public class IncrementalScanTests
{
    private static readonly DateTime LastScan = new(2026, 10, 20, 12, 0, 0, DateTimeKind.Utc);

    private sealed class FakeGrammarClient(List<string> checkedTexts, bool fails) : IGrammarCheckClient
    {
        public Task<IReadOnlyList<GrammarIssueDto>> CheckAsync(string text, string language, CancellationToken ct = default)
        {
            lock (checkedTexts)
            {
                checkedTexts.Add(text);
            }

            if (fails)
            {
                throw new InvalidOperationException("provider down");
            }

            IReadOnlyList<GrammarIssueDto> none = [];
            return Task.FromResult(none);
        }
    }

    private sealed record Page(Guid Key, string Name, DateTime Updated, string Text);

    private static Page PageOf(string name, DateTime updated) => new(Guid.NewGuid(), name, updated, $"text of {name}");

    private static GrammarIssueDto Issue(string word) => new()
    {
        PropertyAlias = "body",
        IssueType = "spelling",
        Source = "Hunspell",
        Message = $"Possible spelling issue: \"{word}\"",
        OriginalText = word,
        Suggestions = ["fix"],
        Offset = 0,
        Length = word.Length
    };

    private static PageScanResultDto Reported(Page page, params GrammarIssueDto[] issues) => new()
    {
        NodeId = page.Key,
        Name = page.Name,
        EditPath = "old",
        Issues = issues
    };

    private static ScanResultDto Previous(IEnumerable<PageScanResultDto> pages, params Guid[] incomplete)
    {
        PageScanResultDto[] reported = pages.ToArray();
        return new ScanResultDto
        {
            ScannedUtc = LastScan,
            Pages = reported,
            TotalIssues = reported.Sum(page => page.IssueCount),
            IncompleteNodeIds = incomplete
        };
    }

    /// <summary>
    /// A site whose root pages are <paramref name="pages"/>. Spelling finds <paramref name="misspelled"/> in
    /// a page's text; grammar finds nothing and records the texts it was asked to check.
    /// </summary>
    private static (ContentScanService Service, List<string> GrammarChecked) CreateService(
        Page[] pages,
        string? misspelled = null,
        Func<string, bool>? ignored = null,
        bool grammarFails = false)
    {
        var extractor = new Mock<ITextPropertyExtractor>();
        var roots = new List<IContent>();

        foreach (Page page in pages)
        {
            var property = new Mock<IProperty>();
            property.SetupGet(p => p.Alias).Returns("body");
            extractor
                .Setup(e => e.ExtractAll(property.Object))
                .Returns([new ExtractedTextProperty("body", "Umbraco.TextBox", page.Text, page.Text, "body")]);

            var collection = new Mock<IPropertyCollection>();
            collection.Setup(c => c.GetEnumerator()).Returns(() => new List<IProperty> { property.Object }.GetEnumerator());

            var contentType = new Mock<ISimpleContentType>();
            contentType.SetupGet(t => t.Alias).Returns("page");

            var content = new Mock<IContent>();
            content.SetupGet(c => c.Id).Returns(roots.Count + 1);
            content.SetupGet(c => c.Key).Returns(page.Key);
            content.SetupGet(c => c.Name).Returns(page.Name);
            content.SetupGet(c => c.UpdateDate).Returns(page.Updated);
            content.SetupGet(c => c.Properties).Returns(collection.Object);
            content.SetupGet(c => c.ContentType).Returns(contentType.Object);
            roots.Add(content.Object);
        }

        var contentService = new Mock<IContentService>();
        contentService.Setup(s => s.GetRootContent()).Returns(roots);
        long total = 0;
#pragma warning disable CS0618 // The scanner uses the same overload.
        contentService
            .Setup(s => s.GetPagedChildren(It.IsAny<int>(), It.IsAny<long>(), It.IsAny<int>(), out total, It.IsAny<IQuery<IContent>?>(), It.IsAny<Ordering?>()))
            .Returns([]);
#pragma warning restore CS0618

        var spelling = new Mock<ISpellCheckService>();
        spelling
            .Setup(s => s.Check(It.IsAny<string>(), It.IsAny<string?>()))
            .Returns((string text, string? _) => misspelled is not null && text.Contains(misspelled)
                ? [new SpellingIssue(text.IndexOf(misspelled, StringComparison.Ordinal), misspelled.Length, misspelled, ["fix"])]
                : []);

        var ignoredWords = new Mock<IIgnoredWordStore>();
        ignoredWords.Setup(s => s.IsIgnored(It.IsAny<string>())).Returns((string word) => ignored?.Invoke(word) ?? false);

        var rateLimiter = new Mock<IGrammarScanRateLimiter>();
        rateLimiter.Setup(r => r.WaitAsync(It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);

        var availability = new Mock<IGrammarAvailability>();
        availability.Setup(a => a.IsConfiguredAsync(It.IsAny<CancellationToken>())).ReturnsAsync(true);

        List<string> grammarChecked = [];
        var service = new ContentScanService(
            contentService.Object,
            extractor.Object,
            spelling.Object,
            ignoredWords.Object,
            new FakeGrammarClient(grammarChecked, grammarFails),
            availability.Object,
            rateLimiter.Object,
            Microsoft.Extensions.Options.Options.Create(new GrammarOptions()),
            new Mock<IPublishedUrlProvider>().Object,
            NullLogger<ContentScanService>.Instance);

        return (service, grammarChecked);
    }

    [Fact]
    public async Task OnlyPagesEditedSinceTheLastReportAreChecked()
    {
        Page untouched = PageOf("Untouched", LastScan.AddDays(-3));
        Page edited = PageOf("Edited", LastScan.AddMinutes(5));
        var (service, grammarChecked) = CreateService([untouched, edited], misspelled: "text");

        ScanResultDto result = await service.ScanChangesAsync(Previous([Reported(untouched, Issue("oldissue"))]));

        Assert.Equal([edited.Text], grammarChecked);
        Assert.Equal(1, result.PropertiesChecked);
        Assert.Equal(2, result.NodesScanned);
        Assert.Equal(1, result.NodesRechecked);
    }

    [Fact]
    public async Task UnchangedPagesKeepTheirIssuesAndChangedPagesGetFreshOnes()
    {
        Page untouched = PageOf("Untouched", LastScan.AddDays(-3));
        Page edited = PageOf("Edited", LastScan.AddMinutes(5));
        var (service, _) = CreateService([untouched, edited], misspelled: "text");

        ScanResultDto result = await service.ScanChangesAsync(
            Previous([Reported(untouched, Issue("kept")), Reported(edited, Issue("stale"))]));

        PageScanResultDto carried = Assert.Single(result.Pages, page => page.NodeId == untouched.Key);
        Assert.Equal("kept", Assert.Single(carried.Issues).OriginalText);

        PageScanResultDto refreshed = Assert.Single(result.Pages, page => page.NodeId == edited.Key);
        Assert.Equal("text", Assert.Single(refreshed.Issues).OriginalText);

        Assert.Equal(2, result.TotalIssues);
    }

    [Fact]
    public async Task APageFixedSinceTheLastReportNoLongerHasIssues()
    {
        Page edited = PageOf("Edited", LastScan.AddMinutes(5));
        var (service, _) = CreateService([edited]);

        ScanResultDto result = await service.ScanChangesAsync(Previous([Reported(edited, Issue("stale"))]));

        Assert.Empty(result.Pages);
        Assert.Equal(0, result.TotalIssues);
    }

    [Fact]
    public async Task PagesTheLastReportCouldNotFullyCheckAreCheckedAgain()
    {
        Page untouched = PageOf("Untouched", LastScan.AddDays(-3));
        var (service, grammarChecked) = CreateService([untouched]);

        ScanResultDto result = await service.ScanChangesAsync(Previous([], untouched.Key));

        Assert.Equal([untouched.Text], grammarChecked);
        Assert.Equal(1, result.NodesRechecked);
    }

    [Fact]
    public async Task AReportWithWarningsButNoRecordOfWhichPagesIsNotUsedAsABaseline()
    {
        // Reports saved before incomplete pages were recorded: some pages may have had a check skipped, and we can't tell which.
        Page first = PageOf("First", LastScan.AddDays(-3));
        Page second = PageOf("Second", LastScan.AddDays(-3));
        var (service, grammarChecked) = CreateService([first, second]);
        ScanResultDto previous = Previous([Reported(first, Issue("kept"))]);
        previous.Warnings = ["Skipped grammar check for Second (2)/body: no response from the AI provider."];

        ScanResultDto result = await service.ScanChangesAsync(previous);

        Assert.Equal(2, grammarChecked.Count);
        Assert.Null(result.NodesRechecked);
    }

    [Fact]
    public async Task AReportWithWarningsAndARecordOfWhichPagesIsStillABaseline()
    {
        Page first = PageOf("First", LastScan.AddDays(-3));
        Page second = PageOf("Second", LastScan.AddDays(-3));
        var (service, grammarChecked) = CreateService([first, second]);
        ScanResultDto previous = Previous([], second.Key);
        previous.Warnings = ["Skipped grammar check for Second (2)/body: no response from the AI provider."];

        ScanResultDto result = await service.ScanChangesAsync(previous);

        Assert.Equal([second.Text], grammarChecked);
        Assert.Equal(1, result.NodesRechecked);
    }

    [Fact]
    public async Task NothingIsCheckedWhenNothingHasChanged()
    {
        Page untouched = PageOf("Untouched", LastScan.AddDays(-3));
        var (service, grammarChecked) = CreateService([untouched]);

        ScanResultDto result = await service.ScanChangesAsync(Previous([Reported(untouched, Issue("kept"))]));

        Assert.Empty(grammarChecked);
        Assert.Equal(0, result.NodesRechecked);
        Assert.Equal(1, result.TotalIssues);
    }

    [Fact]
    public async Task WordsIgnoredSinceTheLastReportDropOutOfCarriedOverPages()
    {
        Page untouched = PageOf("Untouched", LastScan.AddDays(-3));
        var (service, _) = CreateService([untouched], ignored: word => word == "brandname");

        ScanResultDto result = await service.ScanChangesAsync(
            Previous([Reported(untouched, Issue("brandname"), Issue("typo"))]));

        PageScanResultDto page = Assert.Single(result.Pages);
        Assert.Equal("typo", Assert.Single(page.Issues).OriginalText);
        Assert.Equal(1, result.TotalIssues);
    }

    [Fact]
    public async Task PagesNoLongerInTheTreeAreDropped()
    {
        Page untouched = PageOf("Untouched", LastScan.AddDays(-3));
        Page deleted = PageOf("Deleted", LastScan.AddDays(-3));
        var (service, _) = CreateService([untouched]);

        ScanResultDto result = await service.ScanChangesAsync(
            Previous([Reported(untouched, Issue("a")), Reported(deleted, Issue("b"))]));

        Assert.Equal(untouched.Key, Assert.Single(result.Pages).NodeId);
    }

    [Fact]
    public async Task TheNewReportIsDatedFromWhenTheScanStarted()
    {
        Page untouched = PageOf("Untouched", LastScan.AddDays(-3));
        var (service, _) = CreateService([untouched]);
        DateTime before = DateTime.UtcNow;

        ScanResultDto result = await service.ScanChangesAsync(Previous([]));

        Assert.InRange(result.ScannedUtc, before, DateTime.UtcNow);
    }

    [Fact]
    public async Task PagesWithSkippedChecksAreRememberedForNextTime()
    {
        Page page = PageOf("Page", LastScan.AddMinutes(5));
        var (service, _) = CreateService([page], grammarFails: true);

        ScanResultDto result = await service.ScanAsync();

        Assert.Equal(page.Key, Assert.Single(result.IncompleteNodeIds));
    }

    [Fact]
    public async Task CleanScansReportNoIncompletePages()
    {
        Page page = PageOf("Page", LastScan.AddMinutes(5));
        var (service, _) = CreateService([page]);

        ScanResultDto result = await service.ScanAsync();

        Assert.Empty(result.IncompleteNodeIds);
    }
}
