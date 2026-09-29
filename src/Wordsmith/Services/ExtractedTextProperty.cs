namespace Wordsmith.Services;

/// <summary>
/// A single piece of natural-language text extracted from a content property (or from
/// a nested Block List / Block Grid item within one), ready to be spell/grammar checked.
/// </summary>
/// <param name="PropertyAlias">The alias of the property (or nested block property) the text came from.</param>
/// <param name="EditorAlias">The property editor alias, when known ("unknown" for values extracted from raw block JSON).</param>
/// <param name="SourceText">The original, un-normalized text (may contain HTML markup).</param>
/// <param name="PlainText">The normalized, plain-text version used for checking.</param>
/// <param name="PropertyPath">
/// A human-readable path describing where this text lives, e.g. "bodyText" for a top-level
/// property, or "bodyText > block[2] > summary" for text nested inside a Block List/Grid item.
/// </param>
public sealed record ExtractedTextProperty(
    string PropertyAlias,
    string EditorAlias,
    string SourceText,
    string PlainText,
    string PropertyPath);
