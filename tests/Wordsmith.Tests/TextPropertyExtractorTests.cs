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

    // A Block List item can hold a rich text field, which Umbraco stores as a {markup, blocks} envelope.
    private const string BlockListWithRichTextObject = """
        {"layout":{},"contentData":[{"contentTypeKey":"c1","key":"k1","values":[
          {"alias":"richBody","value":{"markup":"<p>Embedded rich text inside a block.</p>","blocks":{"layout":{},"contentData":[],"settingsData":[],"expose":[]}}}
        ]}],"settingsData":[],"expose":[]}
        """;

    [Fact]
    public void ExtractAll_RichTextFieldInsideABlock_IsChecked_WhenStoredAsAnObject()
    {
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("blocks", "Umbraco.BlockList", BlockListWithRichTextObject);

        ExtractedTextProperty found = Assert.Single(extractor.ExtractAll(property));

        Assert.Equal("Embedded rich text inside a block.", found.PlainText);
        Assert.Equal("blocks > block[0] > richBody", found.PropertyPath);
    }

    [Fact]
    public void ExtractAll_RichTextFieldInsideABlock_IsChecked_WhenStoredAsAJsonString()
    {
        const string json = """
            {"layout":{},"contentData":[{"contentTypeKey":"c1","key":"k1","values":[
              {"alias":"richBody","value":"{\"markup\":\"<p>Embedded rich text inside a block.</p>\",\"blocks\":{\"layout\":{},\"contentData\":[],\"settingsData\":[],\"expose\":[]}}"}
            ]}],"settingsData":[],"expose":[]}
            """;
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("blocks", "Umbraco.BlockList", json);

        ExtractedTextProperty found = Assert.Single(extractor.ExtractAll(property));

        Assert.Equal("Embedded rich text inside a block.", found.PlainText);
    }

    // A rich text field is text whatever its length, as it is at the top level: a short heading or one-word
    // paragraph still has to reach the spell checker.
    [Theory]
    [InlineData("<p>Welcomme</p>", "Welcomme")]
    [InlineData("<p>Contactt us</p>", "Contactt us")]
    public void ExtractAll_ShortRichTextFieldInsideABlock_IsChecked_WhenStoredAsAnObject(string markup, string expected)
    {
        string json = """
            {"layout":{},"contentData":[{"contentTypeKey":"c1","key":"k1","values":[
              {"alias":"richBody","value":{"markup":"MARKUP","blocks":{"layout":{},"contentData":[],"settingsData":[],"expose":[]}}}
            ]}],"settingsData":[],"expose":[]}
            """.Replace("MARKUP", markup);
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("blocks", "Umbraco.BlockList", json);

        ExtractedTextProperty found = Assert.Single(extractor.ExtractAll(property));

        Assert.Equal(expected, found.PlainText);
        Assert.Equal("blocks > block[0] > richBody", found.PropertyPath);
    }

    [Fact]
    public void ExtractAll_ShortRichTextFieldInsideABlock_IsChecked_WhenStoredAsAJsonString()
    {
        const string json = """
            {"layout":{},"contentData":[{"contentTypeKey":"c1","key":"k1","values":[
              {"alias":"richBody","value":"{\"markup\":\"<p>Welcomme</p>\",\"blocks\":{\"layout\":{},\"contentData\":[],\"settingsData\":[],\"expose\":[]}}"}
            ]}],"settingsData":[],"expose":[]}
            """;
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("blocks", "Umbraco.BlockList", json);

        ExtractedTextProperty found = Assert.Single(extractor.ExtractAll(property));

        Assert.Equal("Welcomme", found.PlainText);
    }

    [Fact]
    public void ExtractAll_EmptyRichTextFieldInsideABlock_IsStillSkipped()
    {
        const string json = """
            {"layout":{},"contentData":[{"contentTypeKey":"c1","key":"k1","values":[
              {"alias":"richBody","value":{"markup":"<p>  </p>","blocks":{"layout":{},"contentData":[],"settingsData":[],"expose":[]}}}
            ]}],"settingsData":[],"expose":[]}
            """;
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("blocks", "Umbraco.BlockList", json);

        Assert.Empty(extractor.ExtractAll(property));
    }

    [Fact]
    public void ExtractAll_BlocksNestedInsideARichTextFieldInsideABlock_AreChecked()
    {
        const string json = """
            {"layout":{},"contentData":[{"contentTypeKey":"c1","key":"k1","values":[
              {"alias":"richBody","value":{"markup":"<p>Outer markup with enough words.</p>","blocks":{"layout":{},
                "contentData":[{"contentTypeKey":"c2","key":"k2","values":[{"alias":"caption","value":"A caption that is long enough to check."}]}],
                "settingsData":[],"expose":[]}}}
            ]}],"settingsData":[],"expose":[]}
            """;
        var extractor = new TextPropertyExtractor();
        IProperty property = CreateProperty("blocks", "Umbraco.BlockList", json);

        List<ExtractedTextProperty> found = extractor.ExtractAll(property).ToList();

        Assert.Equal(
            ["blocks > block[0] > richBody", "blocks > block[0] > richBody > block[0] > caption"],
            found.Select(f => f.PropertyPath));
    }
}
