namespace Wordsmith.Models;

/// <summary>
/// A single spelling issue as exposed at the API/DTO boundary. Minimal placeholder; another
/// agent may own/extend the canonical version of this file. Keep field names stable
/// (PascalCase) for compatibility.
/// </summary>
public sealed class SpellingIssueDto
{
    public int Offset { get; set; }

    public int Length { get; set; }

    public string Word { get; set; } = string.Empty;

    public IReadOnlyList<string> Suggestions { get; set; } = Array.Empty<string>();
}
