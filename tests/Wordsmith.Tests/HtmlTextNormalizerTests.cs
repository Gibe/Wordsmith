using Wordsmith.Services;
using Xunit;

namespace Wordsmith.Tests;

public class HtmlTextNormalizerTests
{
    [Fact]
    public void Normalize_StripsTags_AndDecodesEntities()
    {
        string result = HtmlTextNormalizer.Normalize("<p>Hello &amp; welcome, <strong>friend</strong>!</p>");

        Assert.DoesNotContain("<", result);
        Assert.Contains("Hello & welcome", result);
        Assert.Contains("friend", result);
    }

    [Fact]
    public void Normalize_RemovesScriptAndStyleContent()
    {
        string result = HtmlTextNormalizer.Normalize("<p>Visible</p><script>alert('x')</script><style>.a{}</style>");

        Assert.Equal("Visible", result);
    }

    [Fact]
    public void Normalize_SeparatesTextAtBlockBoundaries()
    {
        string result = HtmlTextNormalizer.Normalize("<p>First</p><p>Second</p>");

        Assert.Equal("First Second", result);
    }

    [Fact]
    public void Normalize_EmptyOrWhitespace_ReturnsEmptyString()
    {
        Assert.Equal(string.Empty, HtmlTextNormalizer.Normalize(""));
        Assert.Equal(string.Empty, HtmlTextNormalizer.Normalize("   "));
    }

    [Fact]
    public void Normalize_CollapsesRepeatedWhitespace()
    {
        string result = HtmlTextNormalizer.Normalize("Too    many     spaces");

        Assert.Equal("Too many spaces", result);
    }
}
