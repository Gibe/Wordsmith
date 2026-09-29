namespace Wordsmith.Models;

public class EditorGrammarCheckResultDto
{
    public required string PropertyAlias { get; init; }

    public required IReadOnlyList<GrammarIssueDto> Issues { get; init; }

    public required IReadOnlyList<string> Warnings { get; init; }

    public int CheckedTextLength { get; init; }
}
