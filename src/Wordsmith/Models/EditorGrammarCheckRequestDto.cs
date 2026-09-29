namespace Wordsmith.Models;

public class EditorGrammarCheckRequestDto
{
    public string? ContentKey { get; init; }

    public int? ContentId { get; init; }

    public string? PropertyAlias { get; init; }

    /// <summary>
    /// The culture to check against, e.g. "en-GB".
    /// </summary>
    public string? Culture { get; init; }

    public string? Segment { get; init; }

    public string? Html { get; init; }

    public string? Text { get; init; }
}
