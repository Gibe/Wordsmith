namespace Wordsmith.Options;

public class SpellingOptions
{
    public const string SectionName = "Wordsmith:Spelling";

    /// <summary>
    /// The culture used when no culture is supplied, or when the supplied culture
    /// has no matching dictionary loaded.
    /// </summary>
    public string DefaultCulture { get; set; } = "en-GB";

    /// <summary>
    /// The cultures whose dictionaries should be loaded, e.g. "en-GB", "en-US".
    /// </summary>
    public IReadOnlyList<string> SupportedCultures { get; set; } = new[] { "en-GB", "en-US" };

    /// <summary>
    /// Maximum number of suggestions to return per misspelled word.
    /// </summary>
    public int MaxSuggestions { get; set; } = 5;
}
