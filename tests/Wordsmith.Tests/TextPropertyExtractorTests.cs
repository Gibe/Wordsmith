using Moq;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.PropertyEditors;
using Wordsmith.Services;
using Xunit;

namespace Wordsmith.Tests;

public class TextPropertyExtractorTests
{
    private static IProperty CreateProperty(string alias, string editorAlias, object? value)
    {
        var propertyType = new Mock<IPropertyType>();
        propertyType.SetupGet(p => p.PropertyEditorAlias).Returns(editorAlias);

        var property = new Mock<IProperty>();
        property.SetupGet(p => p.Alias).Returns(alias);
        property.SetupGet(p => p.PropertyType).Returns(propertyType.Object);
        property.Setup(p => p.GetValue(
                It.IsAny<string?>(),
                It.IsAny<string?>(),
                It.IsAny<bool>()))
            .Returns(value);

        return property.Object;
    }

    [Fact]
    public void TryExtract_RichText_ReturnsNormalizedText()
    {
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("bodyText", "Umbraco.RichText", "<p>Hello world, this is content.</p>");

        bool extracted = extractor.TryExtract(property, out ExtractedTextProperty result);

        Assert.True(extracted);
        Assert.Equal("Hello world, this is content.", result.PlainText);
        Assert.Equal("bodyText", result.PropertyPath);
    }

    [Fact]
    public void TryExtract_IgnoredEditor_ReturnsFalse()
    {
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("image", "Umbraco.MediaPicker3", "1234");

        bool extracted = extractor.TryExtract(property, out _);

        Assert.False(extracted);
    }

    [Fact]
    public void TryExtract_EmptyValue_ReturnsFalse()
    {
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("bodyText", "Umbraco.RichText", "");

        bool extracted = extractor.TryExtract(property, out _);

        Assert.False(extracted);
    }

    [Fact]
    public void ExtractAll_BlockList_RecursesIntoNestedProperties()
    {
        var extractor = new TextPropertyExtractor();

        string blockJson = """
        {
            "contentData": [
                {
                    "contentTypeKey": "11111111-1111-1111-1111-111111111111",
                    "key": "22222222-2222-2222-2222-222222222222",
                    "values": [
                        { "alias": "summary", "value": "This block has a nested summary sentence here." }
                    ]
                }
            ],
            "layout": {}
        }
        """;

        IProperty property = CreateProperty("bodyBlocks", "Umbraco.BlockList", blockJson);

        var results = extractor.ExtractAll(property).ToList();

        Assert.Single(results);
        Assert.Equal("bodyBlocks > block[0] > summary", results[0].PropertyPath);
        Assert.Equal("This block has a nested summary sentence here.", results[0].PlainText);
    }

    [Fact]
    public void ExtractAll_BlockListWithNestedBlocks_RecursesMultipleLevels()
    {
        var extractor = new TextPropertyExtractor();

        string nestedBlockJson = """
        {
            "contentData": [
                {
                    "values": [
                        { "alias": "caption", "value": "Deeply nested caption text goes here." }
                    ]
                }
            ]
        }
        """.Replace("\r", "").Replace("\n", "");

        string outerBlockJson = $$"""
        {
            "contentData": [
                {
                    "values": [
                        { "alias": "nestedBlocks", "value": {{System.Text.Json.JsonSerializer.Serialize(nestedBlockJson)}} }
                    ]
                }
            ]
        }
        """;

        IProperty property = CreateProperty("bodyBlocks", "Umbraco.BlockGrid", outerBlockJson);

        var results = extractor.ExtractAll(property).ToList();

        Assert.Single(results);
        Assert.Equal("Deeply nested caption text goes here.", results[0].PlainText);
        Assert.Equal("bodyBlocks > block[0] > nestedBlocks > block[0] > caption", results[0].PropertyPath);
    }

    [Fact]
    public void ExtractAll_BlockEditorWithNoIssues_ReturnsEmpty()
    {
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("bodyBlocks", "Umbraco.BlockList", "{}");

        var results = extractor.ExtractAll(property).ToList();

        Assert.Empty(results);
    }

    [Theory]
    [InlineData("Hi", false)]
    [InlineData("This is a proper sentence with enough words.", true)]
    [InlineData("{\"not\":\"language\"}", false)]
    public void LooksLikeNaturalLanguage_ClassifiesCorrectly(string text, bool expected)
    {
        bool result = TextPropertyExtractor.LooksLikeNaturalLanguage(text);

        Assert.Equal(expected, result);
    }

    // Rich text saved from the backoffice is stored as JSON, not HTML.
    private const string RichTextJsonMarkupOnly =
        """{"markup":"<p>Welcome to our company, we are glad you are here.</p>","blocks":{"layout":{},"contentData":[],"settingsData":[],"expose":[]}}""";

    [Fact]
    public void TryExtract_RichTextJsonValue_ChecksTheMarkupNotTheJsonKeys()
    {
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("bodyText", "Umbraco.RichText", RichTextJsonMarkupOnly);

        bool extracted = extractor.TryExtract(property, out ExtractedTextProperty result);

        Assert.True(extracted);
        Assert.Equal("Welcome to our company, we are glad you are here.", result.PlainText);
        Assert.DoesNotContain("contentData", result.PlainText);
        Assert.DoesNotContain("settingsData", result.PlainText);
    }

    [Fact]
    public void ExtractAll_RichTextJsonValue_YieldsTheMarkupOnce()
    {
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("bodyText", "Umbraco.RichText", RichTextJsonMarkupOnly);

        List<ExtractedTextProperty> results = extractor.ExtractAll(property).ToList();

        ExtractedTextProperty only = Assert.Single(results);
        Assert.Equal("bodyText", only.PropertyPath);
    }

    [Fact]
    public void ExtractAll_RichTextWithBlocks_AlsoChecksTheTextInsideTheBlocks()
    {
        const string json = """
            {"markup":"<p>Intro paragraph with enough words to count.</p>",
             "blocks":{"layout":{},
               "contentData":[{"contentTypeKey":"c1","key":"k1","values":[{"alias":"heading","value":"A heading that is long enough to check."}]}],
               "settingsData":[],"expose":[]}}
            """;
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("bodyText", "Umbraco.RichText", json);

        List<ExtractedTextProperty> results = extractor.ExtractAll(property).ToList();

        Assert.Equal(2, results.Count);
        Assert.Equal("Intro paragraph with enough words to count.", results[0].PlainText);
        Assert.Equal("bodyText > block[0] > heading", results[1].PropertyPath);
        Assert.Equal("A heading that is long enough to check.", results[1].PlainText);
    }

    [Fact]
    public void TryExtract_RichTextJsonWithNothingInIt_ReturnsFalse()
    {
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty(
            "bodyText",
            "Umbraco.RichText",
            """{"markup":"","blocks":{"layout":{},"contentData":[],"settingsData":[],"expose":[]}}""");

        Assert.False(extractor.TryExtract(property, out _));
    }

    [Fact]
    public void TryExtract_RichTextValueThatIsBrokenJson_DoesNotThrow()
    {
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("bodyText", "Umbraco.RichText", """{"markup": "<p>cut off""");

        Assert.Null(Record.Exception(() => extractor.TryExtract(property, out _)));
    }
}
