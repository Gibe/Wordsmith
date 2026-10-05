using Wordsmith.Services.Grammar;
using Xunit;

namespace Wordsmith.Tests;

public class GrammarJsonUtilsTests
{
    [Theory]
    [InlineData("```json\n[{\"offset\":0}]\n```", "[{\"offset\":0}]")]
    [InlineData("```\n[{\"offset\":0}]\n```", "[{\"offset\":0}]")]
    [InlineData("[{\"offset\":0}]", "[{\"offset\":0}]")]
    public void StripCodeFences_RemovesMarkdownFencesWhenPresent(string input, string expected)
    {
        string result = GrammarJsonUtils.StripCodeFences(input);

        Assert.Equal(expected, result);
    }

    [Fact]
    public void StripCodeFences_EmptyString_ReturnsEmptyString()
    {
        Assert.Equal(string.Empty, GrammarJsonUtils.StripCodeFences(string.Empty));
    }

    [Fact]
    public void ToDto_ClampsOffsetAndLengthToTextBounds()
    {
        var issue = new ProviderIssueJson
        {
            Offset = 100,
            Length = 50,
            Message = "Too far out of range",
            Suggestions = ["fix"],
            IssueType = "grammar"
        };

        var dto = issue.ToDto("short text", "Gemini");

        Assert.Equal("short text".Length, dto.Offset);
        Assert.Equal(0, dto.Length);
        Assert.Equal(string.Empty, dto.OriginalText);
        Assert.Equal("Gemini", dto.Source);
    }

    [Fact]
    public void ToDto_ValidOffsetAndLength_DerivesOriginalTextSubstring()
    {
        var issue = new ProviderIssueJson
        {
            Offset = 6,
            Length = 5,
            Message = "issue",
            Suggestions = [],
            IssueType = "style"
        };

        var dto = issue.ToDto("Hello world", "OpenAi");

        Assert.Equal("world", dto.OriginalText);
        Assert.Equal("style", dto.IssueType);
    }

    [Fact]
    public void ToDto_MissingMessage_FallsBackToShortMessage()
    {
        var issue = new ProviderIssueJson
        {
            Offset = 0,
            Length = 5,
            Message = null,
            ShortMessage = "short",
            Suggestions = []
        };

        var dto = issue.ToDto("Hello world", "Anthropic");

        Assert.Equal("short", dto.Message);
        Assert.Equal("grammar", dto.IssueType);
    }

    [Fact]
    public void ToDto_QuotedOriginalTextWithWrongOffset_LocatesRealSpanByQuote()
    {
        // Reproduces the observed bug: the model's numeric offset/length was wrong (pointing a
        // few characters early/short, producing garbled fragments like "and w" or "ng excel"),
        // but it can reliably quote the actual misspelled word. The quote must win.
        var issue = new ProviderIssueJson
        {
            OriginalText = "excelent",
            Offset = 3, // deliberately wrong - nowhere near "excelent" in the text below
            Length = 4,
            Message = "Spelling mistake",
            Suggestions = ["excellent"],
            IssueType = "spelling"
        };

        var dto = issue.ToDto("We have been providing excelent servcie to our customers.", "Gemini");

        Assert.Equal("excelent", dto.OriginalText);
        Assert.Equal(23, dto.Offset);
        Assert.Equal(8, dto.Length);
    }

    [Fact]
    public void ToDto_QuotedOriginalTextNotFoundInText_FallsBackToOffsetLength()
    {
        var issue = new ProviderIssueJson
        {
            OriginalText = "not actually in the text",
            Offset = 0,
            Length = 5,
            Message = "issue",
            Suggestions = [],
            IssueType = "grammar"
        };

        var dto = issue.ToDto("Hello world", "Gemini");

        Assert.Equal("Hello", dto.OriginalText);
        Assert.Equal(0, dto.Offset);
        Assert.Equal(5, dto.Length);
    }

    [Fact]
    public void ToDto_QuotedOriginalTextAppearingTwice_PrefersOccurrenceNearReportedOffset()
    {
        var issue = new ProviderIssueJson
        {
            OriginalText = "the cat",
            Offset = 20, // near the second occurrence
            Length = 7,
            Message = "issue",
            Suggestions = [],
            IssueType = "style"
        };

        var text = "the cat sat down. Later, the cat ran away.";
        var dto = issue.ToDto(text, "Gemini");

        int secondOccurrence = text.IndexOf("the cat", 1, StringComparison.Ordinal);
        Assert.Equal(secondOccurrence, dto.Offset);
    }
}
