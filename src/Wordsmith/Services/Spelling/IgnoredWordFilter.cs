using Wordsmith.Models;

namespace Wordsmith.Services.Spelling;

/// <summary>
/// Drops spelling-type issues for ignored words. Hunspell already skips them, but the grammar
/// provider (Umbraco.AI) independently flags misspellings too - previously de-duplication hid
/// those behind the Hunspell issue, so once Hunspell stops reporting a word the AI's copy has to
/// be filtered as well or the word keeps appearing.
/// </summary>
internal static class IgnoredWordFilter
{
    public static IReadOnlyList<GrammarIssueDto> RemoveIgnoredSpelling(
        IReadOnlyList<GrammarIssueDto> issues,
        IIgnoredWordStore ignoredWords)
        => issues
            .Where(issue => !(string.Equals(issue.IssueType, "spelling", StringComparison.OrdinalIgnoreCase)
                              && !string.IsNullOrWhiteSpace(issue.OriginalText)
                              && ignoredWords.IsIgnored(issue.OriginalText)))
            .ToList();
}
