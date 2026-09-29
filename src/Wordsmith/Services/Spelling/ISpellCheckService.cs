namespace Wordsmith.Services.Spelling;

/// <summary>
/// A single spelling issue found in a piece of text, as reported by <see cref="ISpellCheckService"/>.
/// </summary>
public sealed record SpellingIssue(int Offset, int Length, string Word, IReadOnlyList<string> Suggestions);

/// <summary>
/// Stub interface (minimal, until superseded by the spelling-services agent's implementation).
/// Checks a piece of plain text for spelling issues.
/// </summary>
public interface ISpellCheckService
{
    IEnumerable<SpellingIssue> Check(string text, string? cultureOrLanguage);
}
