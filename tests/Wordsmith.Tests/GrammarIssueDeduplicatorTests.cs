using Wordsmith.Models;
using Wordsmith.Services;
using Xunit;

namespace Wordsmith.Tests;

public class GrammarIssueDeduplicatorTests
{
    private static GrammarIssueDto MakeIssue(int offset, int length, string originalText, string source) => new()
    {
        PropertyAlias = "bodyText",
        IssueType = "spelling",
        Source = source,
        Message = $"issue for {originalText}",
        OriginalText = originalText,
        Suggestions = ["fix"],
        Offset = offset,
        Length = length,
    };

    [Fact]
    public void Deduplicate_SameWordFlaggedByTwoSources_KeepsOnlyFirst()
    {
        var issues = new List<GrammarIssueDto>
        {
            MakeIssue(24, 8, "excelent", "Spelling"),
            MakeIssue(24, 8, "excelent", "Gemini"),
        };

        var result = GrammarIssueDeduplicator.Deduplicate(issues);

        Assert.Single(result);
        Assert.Equal("Spelling", result[0].Source);
    }

    [Fact]
    public void Deduplicate_CaseInsensitiveTextMatch_StillCollapses()
    {
        var issues = new List<GrammarIssueDto>
        {
            MakeIssue(0, 5, "Hello", "Spelling"),
            MakeIssue(0, 5, "hello", "Gemini"),
        };

        var result = GrammarIssueDeduplicator.Deduplicate(issues);

        Assert.Single(result);
    }

    [Fact]
    public void Deduplicate_OverlappingButDifferentText_KeepsBoth()
    {
        var issues = new List<GrammarIssueDto>
        {
            MakeIssue(0, 5, "Hello", "Spelling"),
            MakeIssue(3, 8, "lo world", "Gemini"),
        };

        var result = GrammarIssueDeduplicator.Deduplicate(issues);

        Assert.Equal(2, result.Count);
    }

    [Fact]
    public void Deduplicate_NonOverlappingSameText_KeepsBoth()
    {
        var issues = new List<GrammarIssueDto>
        {
            MakeIssue(0, 5, "hello", "Spelling"),
            MakeIssue(20, 5, "hello", "Gemini"),
        };

        var result = GrammarIssueDeduplicator.Deduplicate(issues);

        Assert.Equal(2, result.Count);
    }

    [Fact]
    public void Deduplicate_EmptyList_ReturnsEmpty()
    {
        var result = GrammarIssueDeduplicator.Deduplicate([]);

        Assert.Empty(result);
    }
}
