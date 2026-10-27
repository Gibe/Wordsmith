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

    /// <summary>
    /// How many earlier occurrences of <see cref="OriginalText"/> come before this issue in the field's
    /// text (0 for the first). With <see cref="OriginalText"/> it pins down exactly which occurrence an
    /// issue is about, which is what applying a fix to the real content needs: <see cref="Offset"/> is a
    /// position in a plain-text rendering that can't be mapped back to the stored markup. Null when the
    /// scan couldn't confirm where the issue sits (see <c>IssueLocation</c>), and in reports saved before
    /// this was recorded.
    /// </summary>
    public int? OccurrenceIndex { get; init; }

    /// <summary>A copy of this issue, recorded as found in the given field.</summary>
    public GrammarIssueDto WithPropertyAlias(string propertyAlias) => Copy(propertyAlias, Source, OccurrenceIndex);

    /// <summary>A copy of this issue, attributed to a different engine.</summary>
    public GrammarIssueDto WithSource(string source) => Copy(PropertyAlias, source, OccurrenceIndex);

    /// <summary>A copy of this issue with its occurrence index set.</summary>
    public GrammarIssueDto WithOccurrenceIndex(int? occurrenceIndex) => Copy(PropertyAlias, Source, occurrenceIndex);

    private GrammarIssueDto Copy(string propertyAlias, string source, int? occurrenceIndex) => new()
    {
        PropertyAlias = propertyAlias,
        IssueType = IssueType,
        Source = source,
        Message = Message,
        OriginalText = OriginalText,
        Suggestions = Suggestions,
        Offset = Offset,
        Length = Length,
        OccurrenceIndex = occurrenceIndex
    };
}
