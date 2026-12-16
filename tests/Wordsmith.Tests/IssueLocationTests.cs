using Wordsmith.Models;
using Wordsmith.Services;
using Xunit;

namespace Wordsmith.Tests;

public class IssueLocationTests
{
    //                                 0         1
    //                                 0123456789012345
    private const string RepeatedText = "it is what it is";

    [Theory]
    [InlineData(3, 0)]   // the first "is"
    [InlineData(14, 1)]  // the second "is"
    public void OccurrenceIndexOf_CountsEarlierOccurrences(int offset, int expected)
    {
        Assert.Equal(expected, IssueLocation.OccurrenceIndexOf(RepeatedText, "is", offset));
    }

    [Fact]
    public void OccurrenceIndexOf_IsZeroForTheOnlyOccurrence()
    {
        Assert.Equal(0, IssueLocation.OccurrenceIndexOf("Welcome to our compnay.", "compnay", 15));
    }

    [Fact]
    public void OccurrenceIndexOf_CountsOverlappingOccurrences()
    {
        // "aa" starts at 0, 1 and 2 in "aaaa", so the one at offset 2 has two before it. The browser side counts the same way.
        Assert.Equal(2, IssueLocation.OccurrenceIndexOf("aaaa", "aa", 2));
    }

    [Fact]
    public void OccurrenceIndexOf_IsCaseSensitive_AndCountsTextInsideLongerWords()
    {
        // Occurrences are plain substring matches: the "is" inside "this" counts, the capital "Is" doesn't.
        Assert.Equal(1, IssueLocation.OccurrenceIndexOf("Is this it? is it.", "is", 12));
    }

    [Theory]
    [InlineData("it is what it is", "is", 0)]    // the text at the offset isn't "is"
    [InlineData("it is what it is", "is", 4)]    // off by one
    [InlineData("it is what it is", "is", 15)]   // runs past the end
    [InlineData("it is what it is", "is", -1)]   // before the start
    [InlineData("it is what it is", "", 3)]      // nothing to find
    [InlineData("", "is", 0)]                    // nothing to search
    public void OccurrenceIndexOf_IsNullWhenTheTextIsNotWhereTheOffsetSays(string text, string original, int offset)
    {
        Assert.Null(IssueLocation.OccurrenceIndexOf(text, original, offset));
    }

    [Fact]
    public void OccurrenceIndexOf_HandlesNonAsciiText()
    {
        Assert.Equal(1, IssueLocation.OccurrenceIndexOf("café, café", "café", 6));
    }

    private static GrammarIssueDto Issue() => new()
    {
        PropertyAlias = "body",
        IssueType = "spelling",
        Source = "Hunspell",
        Message = "message",
        OriginalText = "teh",
        Suggestions = ["the"],
        Offset = 7,
        Length = 3,
        OccurrenceIndex = 2
    };

    [Fact]
    public void Copies_KeepEveryOtherField()
    {
        GrammarIssueDto original = Issue();

        foreach (GrammarIssueDto copy in new[]
                 {
                     original.WithPropertyAlias("title"),
                     original.WithSource("Umbraco.AI"),
                     original.WithOccurrenceIndex(5)
                 })
        {
            Assert.Equal("teh", copy.OriginalText);
            Assert.Equal("message", copy.Message);
            Assert.Equal("spelling", copy.IssueType);
            Assert.Equal(["the"], copy.Suggestions);
            Assert.Equal(7, copy.Offset);
            Assert.Equal(3, copy.Length);
        }
    }

    [Fact]
    public void Copies_ChangeOnlyWhatWasAskedFor()
    {
        GrammarIssueDto original = Issue();

        GrammarIssueDto renamed = original.WithPropertyAlias("title");
        Assert.Equal("title", renamed.PropertyAlias);
        Assert.Equal("Hunspell", renamed.Source);
        Assert.Equal(2, renamed.OccurrenceIndex);

        GrammarIssueDto reattributed = original.WithSource("Umbraco.AI");
        Assert.Equal("Umbraco.AI", reattributed.Source);
        Assert.Equal("body", reattributed.PropertyAlias);
        Assert.Equal(2, reattributed.OccurrenceIndex);

        Assert.Equal(5, original.WithOccurrenceIndex(5).OccurrenceIndex);
        Assert.Null(original.WithOccurrenceIndex(null).OccurrenceIndex);
        Assert.Equal(2, original.OccurrenceIndex); // the original is never changed
    }
}
