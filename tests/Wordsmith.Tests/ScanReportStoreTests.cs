using Wordsmith.Models;
using Wordsmith.Persistence;
using Xunit;

namespace Wordsmith.Tests;

public class ScanReportStoreTests
{
    private static GrammarIssueDto Issue(string source) => new()
    {
        PropertyAlias = "body",
        IssueType = "grammar",
        Source = source,
        Message = "message",
        OriginalText = "text",
        Suggestions = ["fix"],
        Offset = 3,
        Length = 4
    };

    private static ScanResultDto Report(params string[] sources) => new()
    {
        Pages =
        [
            new PageScanResultDto
            {
                NodeId = Guid.NewGuid(),
                Name = "Page",
                ContentTypeAlias = "page",
                EditPath = "/",
                Issues = sources.Select(Issue).ToList()
            }
        ]
    };

    [Theory]
    [InlineData("Gemini")]
    [InlineData("OpenAi")]
    [InlineData("Anthropic")]
    public void NormaliseLegacySources_RelabelsOldProviderNames(string legacySource)
    {
        var report = Report(legacySource);

        ScanReportStore.NormaliseLegacySources(report);

        var issue = Assert.Single(report.Pages[0].Issues);
        Assert.Equal("Umbraco.AI", issue.Source);
    }

    [Fact]
    public void NormaliseLegacySources_KeepsCurrentSourcesAndAllOtherFields()
    {
        var report = Report("Hunspell", "Umbraco.AI", "Gemini");

        ScanReportStore.NormaliseLegacySources(report);

        Assert.Equal(["Hunspell", "Umbraco.AI", "Umbraco.AI"], report.Pages[0].Issues.Select(i => i.Source));
        var relabelled = report.Pages[0].Issues[2];
        Assert.Equal("body", relabelled.PropertyAlias);
        Assert.Equal("grammar", relabelled.IssueType);
        Assert.Equal("message", relabelled.Message);
        Assert.Equal("text", relabelled.OriginalText);
        Assert.Equal(["fix"], relabelled.Suggestions);
        Assert.Equal(3, relabelled.Offset);
        Assert.Equal(4, relabelled.Length);
    }

    [Fact]
    public void NormaliseLegacySources_KeepsTheOccurrenceIndex()
    {
        var report = Report("Gemini");
        report.Pages[0].Issues = [report.Pages[0].Issues[0].WithOccurrenceIndex(3)];

        ScanReportStore.NormaliseLegacySources(report);

        Assert.Equal(3, report.Pages[0].Issues[0].OccurrenceIndex);
    }
}
