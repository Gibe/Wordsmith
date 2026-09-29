namespace Wordsmith.Models;

/// <summary>
/// Reports which grammar provider (if any) is configured, for display in the backoffice UI.
/// </summary>
public class GrammarStatusDto
{
    public required string Provider { get; init; }

    public required bool Configured { get; init; }
}
