namespace Wordsmith.Services.Spelling;

/// <summary>
/// The site-wide list of words the spell checker should never flag (brand names, people's names,
/// product names, domain jargon). Matching is case-insensitive.
/// </summary>
public interface IIgnoredWordStore
{
    /// <summary>All ignored words, sorted alphabetically.</summary>
    IReadOnlyList<string> GetAll();

    bool IsIgnored(string word);

    /// <summary>Adds a word. Returns false if it was blank or already on the list.</summary>
    bool Add(string word);

    /// <summary>Removes a word. Returns false if it wasn't on the list.</summary>
    bool Remove(string word);
}
