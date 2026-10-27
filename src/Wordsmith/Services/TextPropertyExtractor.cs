using System.Text.Json;
using System.Text.RegularExpressions;
using Umbraco.Cms.Core.Models;

namespace Wordsmith.Services;

/// <summary>
/// Extracts natural-language text from content properties for spelling/grammar checking.
/// Handles plain text/rich-text editors directly, and recurses into Block List / Block Grid
/// values (stored as JSON matching Umbraco's BlockListValue/BlockGridValue shape) to pull text
/// out of each block's own property values, including nested blocks-within-blocks.
/// </summary>
public partial class TextPropertyExtractor : ITextPropertyExtractor
{
    private static readonly HashSet<string> PreferredEditors = new(StringComparer.OrdinalIgnoreCase)
    {
        "Umbraco.RichText",
        "Umbraco.Tiptap",
        "Umbraco.TextArea",
        "Umbraco.TextBox"
    };

    private static readonly HashSet<string> IgnoredEditors = new(StringComparer.OrdinalIgnoreCase)
    {
        "Umbraco.MediaPicker3",
        "Umbraco.MemberPicker",
        "Umbraco.ContentPicker",
        "Umbraco.MultiNodeTreePicker",
        "Umbraco.DropDown.Flexible",
        "Umbraco.DropDown",
        "Umbraco.CheckBoxList",
        "Umbraco.ColorPicker",
        "Umbraco.UploadField"
    };

    // Handled specially (recursed into) rather than skipped outright.
    private static readonly HashSet<string> BlockEditors = new(StringComparer.OrdinalIgnoreCase)
    {
        "Umbraco.BlockList",
        "Umbraco.BlockGrid"
    };

    public bool TryExtract(IProperty property, out ExtractedTextProperty extractedTextProperty)
    {
        extractedTextProperty = default!;
        object? value = property.GetValue();
        if (value is not string rawText || string.IsNullOrWhiteSpace(rawText))
        {
            return false;
        }

        string editorAlias = property.PropertyType.PropertyEditorAlias ?? string.Empty;
        if (IgnoredEditors.Contains(editorAlias) || BlockEditors.Contains(editorAlias))
        {
            return false;
        }

        // A rich text value saved from the backoffice is JSON ({"markup": "<p>...</p>", "blocks": {...}}),
        // not HTML. Check the markup - the JSON's own keys ("contentData", "settingsData") aren't content.
        if (PreferredEditors.Contains(editorAlias) && TryReadRichTextJson(rawText, out string? markup, out _))
        {
            rawText = markup ?? string.Empty;
        }

        string plainText = HtmlTextNormalizer.Normalize(rawText);
        if (string.IsNullOrWhiteSpace(plainText))
        {
            return false;
        }

        if (!PreferredEditors.Contains(editorAlias) && LooksLikeNaturalLanguage(plainText) is false)
        {
            return false;
        }

        extractedTextProperty = new ExtractedTextProperty(property.Alias, editorAlias, rawText, plainText, property.Alias);
        return true;
    }

    public IEnumerable<ExtractedTextProperty> ExtractAll(IProperty property)
    {
        string editorAlias = property.PropertyType.PropertyEditorAlias ?? string.Empty;

        if (BlockEditors.Contains(editorAlias))
        {
            object? blockValue = property.GetValue();
            if (blockValue is string blockJson && !string.IsNullOrWhiteSpace(blockJson))
            {
                foreach (ExtractedTextProperty extracted in ExtractFromRawBlockJson(blockJson, property.Alias))
                {
                    yield return extracted;
                }
            }

            yield break;
        }

        if (TryExtract(property, out ExtractedTextProperty single))
        {
            yield return single;
        }

        // A rich text editor can hold blocks as well as markup; their text is checked too.
        if (PreferredEditors.Contains(editorAlias)
            && property.GetValue() is string richTextJson
            && TryReadRichTextJson(richTextJson, out _, out string? blocksJson)
            && blocksJson is not null)
        {
            foreach (ExtractedTextProperty extracted in ExtractFromRawBlockJson(blocksJson, property.Alias))
            {
                yield return extracted;
            }
        }
    }

    /// <summary>
    /// Reads a rich text editor's stored value when it is the backoffice's JSON form. Returns false for
    /// anything else (plain HTML, a plain text value, JSON of some other shape), which is then used as it is.
    /// <paramref name="markup"/> is the HTML; <paramref name="blocksJson"/> is the raw "blocks" object, if any.
    /// </summary>
    private static bool TryReadRichTextJson(string raw, out string? markup, out string? blocksJson)
    {
        markup = null;
        blocksJson = null;

        if (!raw.TrimStart().StartsWith('{'))
        {
            return false;
        }

        try
        {
            using JsonDocument document = JsonDocument.Parse(raw);
            JsonElement root = document.RootElement;
            if (root.ValueKind != JsonValueKind.Object
                || !root.TryGetProperty("markup", out JsonElement markupElement)
                || markupElement.ValueKind != JsonValueKind.String)
            {
                return false;
            }

            markup = markupElement.GetString();
            if (root.TryGetProperty("blocks", out JsonElement blocks) && blocks.ValueKind == JsonValueKind.Object)
            {
                blocksJson = blocks.GetRawText();
            }

            return true;
        }
        catch (JsonException)
        {
            return false;
        }
    }

    /// <summary>
    /// Parses a Block List/Grid property's raw JSON value (the `contentData`/`values` shape
    /// used by Umbraco.Cms.Core.Models.Blocks.BlockListValue/BlockGridValue) and extracts text
    /// from every block's own property values, tracking a readable path as it goes.
    /// </summary>
    private static IEnumerable<ExtractedTextProperty> ExtractFromRawBlockJson(string json, string parentPath)
    {
        JsonDocument? document = null;
        try
        {
            document = JsonDocument.Parse(json);
        }
        catch (JsonException)
        {
            yield break;
        }

        using (document)
        {
            if (!document.RootElement.TryGetProperty("contentData", out JsonElement contentData)
                || contentData.ValueKind != JsonValueKind.Array)
            {
                yield break;
            }

            int index = 0;
            foreach (JsonElement block in contentData.EnumerateArray())
            {
                string blockPath = $"{parentPath} > block[{index}]";
                index++;

                if (!block.TryGetProperty("values", out JsonElement values) || values.ValueKind != JsonValueKind.Array)
                {
                    continue;
                }

                foreach (JsonElement valueEntry in values.EnumerateArray())
                {
                    if (!valueEntry.TryGetProperty("alias", out JsonElement aliasElement)
                        || aliasElement.ValueKind != JsonValueKind.String)
                    {
                        continue;
                    }

                    string alias = aliasElement.GetString() ?? string.Empty;
                    if (string.IsNullOrEmpty(alias) || !valueEntry.TryGetProperty("value", out JsonElement valueElement))
                    {
                        continue;
                    }

                    string path = $"{blockPath} > {alias}";
                    foreach (ExtractedTextProperty extracted in ExtractFromJsonValue(alias, valueElement, path))
                    {
                        yield return extracted;
                    }
                }
            }
        }
    }

    private static IEnumerable<ExtractedTextProperty> ExtractFromJsonValue(string alias, JsonElement valueElement, string path)
    {
        switch (valueElement.ValueKind)
        {
            case JsonValueKind.String:
            {
                string raw = valueElement.GetString() ?? string.Empty;
                if (string.IsNullOrWhiteSpace(raw))
                {
                    yield break;
                }

                // A rich text field inside a block is a {markup, blocks} envelope, which holds its own
                // blocks one level down - so it is read as rich text, not as a block container.
                if (TryReadRichTextJson(raw, out string? richMarkup, out string? richBlocks))
                {
                    foreach (ExtractedTextProperty nested in ExtractFromRichText(alias, richMarkup, richBlocks, path))
                    {
                        yield return nested;
                    }

                    yield break;
                }

                if (LooksLikeNestedBlockJson(raw))
                {
                    foreach (ExtractedTextProperty nested in ExtractFromRawBlockJson(raw, path))
                    {
                        yield return nested;
                    }

                    yield break;
                }

                string plainText = HtmlTextNormalizer.Normalize(raw);
                if (string.IsNullOrWhiteSpace(plainText) || !LooksLikeNaturalLanguage(plainText))
                {
                    yield break;
                }

                yield return new ExtractedTextProperty(alias, "unknown", raw, plainText, path);
                break;
            }

            case JsonValueKind.Object:
            {
                // A block value that stores a nested rich text or Block List/Grid value as a JSON object
                // rather than a JSON-encoded string.
                string rawObject = valueElement.GetRawText();
                if (TryReadRichTextJson(rawObject, out string? objectMarkup, out string? objectBlocks))
                {
                    foreach (ExtractedTextProperty nested in ExtractFromRichText(alias, objectMarkup, objectBlocks, path))
                    {
                        yield return nested;
                    }

                    break;
                }

                foreach (ExtractedTextProperty nested in ExtractFromRawBlockJson(rawObject, path))
                {
                    yield return nested;
                }

                break;
            }
        }
    }

    /// <summary>The text of a rich text value found inside a block, and then the text of any blocks it holds.</summary>
    private static IEnumerable<ExtractedTextProperty> ExtractFromRichText(string alias, string? markup, string? blocksJson, string path)
    {
        string plainText = HtmlTextNormalizer.Normalize(markup ?? string.Empty);
        if (!string.IsNullOrWhiteSpace(plainText) && LooksLikeNaturalLanguage(plainText))
        {
            yield return new ExtractedTextProperty(alias, "Umbraco.RichText", markup!, plainText, path);
        }

        if (blocksJson is not null)
        {
            foreach (ExtractedTextProperty nested in ExtractFromRawBlockJson(blocksJson, path))
            {
                yield return nested;
            }
        }
    }

    private static bool LooksLikeNestedBlockJson(string text)
    {
        string trimmed = text.TrimStart();
        if (!trimmed.StartsWith('{'))
        {
            return false;
        }

        return text.Contains("\"contentData\"", StringComparison.Ordinal)
            || text.Contains("\"layout\"", StringComparison.Ordinal);
    }

    internal static bool LooksLikeNaturalLanguage(string text)
    {
        if (text.Length < 12)
        {
            return false;
        }

        if (WhitespaceRegex().Matches(text).Count < 2)
        {
            return false;
        }

        int letterCount = text.Count(char.IsLetter);
        if (letterCount < Math.Max(8, text.Length / 4))
        {
            return false;
        }

        if (JsonLikeRegex().IsMatch(text))
        {
            return false;
        }

        return true;
    }

    [GeneratedRegex(@"\s+")]
    private static partial Regex WhitespaceRegex();

    [GeneratedRegex(@"^\s*[\{\[]")]
    private static partial Regex JsonLikeRegex();
}
