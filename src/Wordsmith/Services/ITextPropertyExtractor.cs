using Umbraco.Cms.Core.Models;

namespace Wordsmith.Services;

public interface ITextPropertyExtractor
{
    /// <summary>
    /// Attempts to extract a single natural-language text value directly from a (non Block
    /// List/Grid) property. Returns false when the property's editor is ignored, or the
    /// value is empty/not text-like.
    /// </summary>
    bool TryExtract(IProperty property, out ExtractedTextProperty extractedTextProperty);

    /// <summary>
    /// Extracts all natural-language text values from a property, recursing into Block List
    /// and Block Grid values to pull text out of each block's own properties (and further
    /// nested blocks). May yield zero, one, or many <see cref="ExtractedTextProperty"/> values
    /// for a single <see cref="IProperty"/>.
    /// </summary>
    IEnumerable<ExtractedTextProperty> ExtractAll(IProperty property);
}
