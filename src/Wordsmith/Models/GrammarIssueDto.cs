namespace Wordsmith.Models;

public class GrammarIssueDto
{
    public required string PropertyAlias { get; init; }

    public required string IssueType { get; init; }

    /// <summary>
    /// The engine that found this issue, e.g. "Hunspell" (spelling) or the configured LLM
    /// provider's name - "Gemini", "OpenAi", "Anthropic" (grammar/style). Distinct from
    /// <see cref="IssueType"/>, which is the issue's category ("spelling"/"grammar"/"style"/...).
    /// </summary>
    public required string Source { get; init; }

    public required string Message { get; init; }

    public required string OriginalText { get; init; }

    public required IReadOnlyList<string> Suggestions { get; init; }

    public int Offset { get; init; }

    public int Length { get; init; }

    /// <summary>A copy of this issue, recorded as found in the given field.</summary>
    public GrammarIssueDto WithPropertyAlias(string propertyAlias) => new()
    {
        PropertyAlias = propertyAlias,
        IssueType = IssueType,
        Source = Source,
        Message = Message,
        OriginalText = OriginalText,
        Suggestions = Suggestions,
        Offset = Offset,
        Length = Length
    };
}
