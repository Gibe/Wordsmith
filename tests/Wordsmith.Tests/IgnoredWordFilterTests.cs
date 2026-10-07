using Moq;
using Wordsmith.Models;
using Wordsmith.Services.Spelling;
using Xunit;

namespace Wordsmith.Tests;

public class IgnoredWordFilterTests
{
    private static GrammarIssueDto Issue(string issueType, string originalText) => new()
    {
        PropertyAlias = "body",
        IssueType = issueType,
        Source = "Umbraco.AI",
        Message = "",
        OriginalText = originalText,
        Suggestions = [],
        Offset = 0,
        Length = originalText.Length
    };

    [Fact]
    public void RemovesSpellingIssuesForIgnoredWords_ButKeepsOtherIssues()
    {
        var store = new Mock<IIgnoredWordStore>();
        store.Setup(s => s.IsIgnored("Gibe")).Returns(true);

        var result = IgnoredWordFilter.RemoveIgnoredSpelling(
            [Issue("spelling", "Gibe"), Issue("spelling", "teh"), Issue("grammar", "Gibe")],
            store.Object);

        Assert.Equal(2, result.Count);
        Assert.DoesNotContain(result, i => i.IssueType == "spelling" && i.OriginalText == "Gibe");
    }
}
