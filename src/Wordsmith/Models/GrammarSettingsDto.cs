namespace Wordsmith.Models;

/// <summary>
/// The currently-effective grammar provider settings, for display in the backoffice UI. The API
/// key itself is never returned — only whether one is configured.
/// </summary>
public class GrammarSettingsDto
{
    public required string Provider { get; init; }

    public required bool ApiKeyConfigured { get; init; }

    public string? Model { get; init; }

    /// <summary>"Database" once configured via the backoffice UI, otherwise "Configuration" (appsettings.json).</summary>
    public required string Source { get; init; }
}

/// <summary>
/// Request body for updating the grammar provider settings from the backoffice UI.
/// </summary>
public class UpdateGrammarSettingsRequestDto
{
    public required string Provider { get; init; }

    /// <summary>
    /// A new API key to store, or null to leave the currently-stored key untouched (e.g. the
    /// admin didn't retype it when just changing the model). Pass an empty string to clear it.
    /// </summary>
    public string? ApiKey { get; init; }

    public string? Model { get; init; }
}
