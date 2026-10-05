using Microsoft.Extensions.Options;
using Wordsmith.Options;
using Wordsmith.Persistence;

namespace Wordsmith.Services.Grammar;

/// <summary>
/// Resolves the grammar provider settings actually in effect: whatever has been configured via
/// the backoffice UI (stored in the database via <see cref="IGrammarProviderSettingsStore"/>)
/// takes precedence once anything has been saved there; otherwise falls back to the
/// <c>appsettings.json</c>-bound <see cref="GrammarProviderOptions"/>. TimeoutSeconds is always
/// sourced from appsettings - it's a developer tuning knob, not something a backoffice user
/// needs to change.
/// </summary>
public interface IGrammarProviderSettingsProvider
{
    GrammarProviderOptions GetEffective();

    /// <summary>Where the currently-effective settings came from - for display in the UI.</summary>
    GrammarSettingsSource GetSource();
}

public enum GrammarSettingsSource
{
    Configuration,
    Database,
}

public sealed class GrammarProviderSettingsProvider : IGrammarProviderSettingsProvider
{
    private readonly IGrammarProviderSettingsStore _store;
    private readonly IOptionsMonitor<GrammarProviderOptions> _configuredOptions;

    public GrammarProviderSettingsProvider(IGrammarProviderSettingsStore store, IOptionsMonitor<GrammarProviderOptions> configuredOptions)
    {
        _store = store;
        _configuredOptions = configuredOptions;
    }

    public GrammarProviderOptions GetEffective()
    {
        GrammarProviderOptions configured = _configuredOptions.CurrentValue;
        StoredGrammarProviderSettings stored = _store.GetStoredSettings();

        if (!stored.HasBeenConfigured)
        {
            return configured;
        }

        return new GrammarProviderOptions
        {
            Provider = stored.Provider!.Value,
            ApiKey = stored.ApiKey,
            Model = string.IsNullOrEmpty(stored.Model) ? null : stored.Model,
            TimeoutSeconds = configured.TimeoutSeconds,
            ScanRequestIntervalMs = configured.ScanRequestIntervalMs,
        };
    }

    public GrammarSettingsSource GetSource() =>
        _store.GetStoredSettings().HasBeenConfigured ? GrammarSettingsSource.Database : GrammarSettingsSource.Configuration;
}
