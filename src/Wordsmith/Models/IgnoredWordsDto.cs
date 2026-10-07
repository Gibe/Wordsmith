namespace Wordsmith.Models;

/// <summary>
/// The site-wide spelling ignore list, plus whether the current user may change it.
/// </summary>
public class IgnoredWordsDto
{
    public required IReadOnlyList<string> Words { get; init; }

    public required bool CanManage { get; init; }
}
