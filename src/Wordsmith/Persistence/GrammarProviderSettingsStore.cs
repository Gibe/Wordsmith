using System.Security.Cryptography;
using Microsoft.AspNetCore.DataProtection;
using Umbraco.Cms.Core.Services;
using Wordsmith.Options;

namespace Wordsmith.Persistence;

/// <summary>
/// The grammar provider settings as currently stored in the database (backoffice-configured),
/// or null fields where nothing has been configured there yet.
/// </summary>
public sealed record StoredGrammarProviderSettings(GrammarProvider? Provider, string? ApiKey, string? Model)
{
    /// <summary>True once anything has been saved via the backoffice UI - distinguishes "never configured" from "configured with Provider=None".</summary>
    public bool HasBeenConfigured => Provider.HasValue;
}

/// <summary>
/// Persists grammar provider settings (Provider/ApiKey/Model) entered via the backoffice UI,
/// so a site owner without access to the codebase/appsettings.json can configure grammar
/// checking. Uses Umbraco's own <see cref="IKeyValueService"/> (a simple string key/value store
/// backed by the CMS database - no new table/migration needed), with the API key encrypted at
/// rest via ASP.NET Core Data Protection.
/// </summary>
public interface IGrammarProviderSettingsStore
{
    StoredGrammarProviderSettings GetStoredSettings();

    /// <param name="apiKey">
    /// Pass a non-empty value to set/replace the stored key, an empty string to clear it, or
    /// null to leave whatever is currently stored untouched (e.g. the caller didn't provide a
    /// new key because they want to keep the existing one).
    /// </param>
    void Save(GrammarProvider provider, string? apiKey, string? model);
}

public sealed class GrammarProviderSettingsStore : IGrammarProviderSettingsStore
{
    private const string ProviderKey = "Wordsmith.GrammarProvider.Provider";
    private const string ApiKeyKey = "Wordsmith.GrammarProvider.ApiKeyProtected";
    private const string ModelKey = "Wordsmith.GrammarProvider.Model";
    private const string ProtectorPurpose = "Wordsmith.GrammarProvider.ApiKey";

    private readonly IKeyValueService _keyValueService;
    private readonly IDataProtector _protector;

    public GrammarProviderSettingsStore(IKeyValueService keyValueService, IDataProtectionProvider dataProtectionProvider)
    {
        _keyValueService = keyValueService;
        _protector = dataProtectionProvider.CreateProtector(ProtectorPurpose);
    }

    public StoredGrammarProviderSettings GetStoredSettings()
    {
        string? providerRaw = _keyValueService.GetValue(ProviderKey);
        GrammarProvider? provider = Enum.TryParse<GrammarProvider>(providerRaw, out GrammarProvider parsed) ? parsed : null;

        string? protectedApiKey = _keyValueService.GetValue(ApiKeyKey);
        string? apiKey = TryUnprotect(protectedApiKey);

        string? model = _keyValueService.GetValue(ModelKey);

        return new StoredGrammarProviderSettings(provider, apiKey, model);
    }

    public void Save(GrammarProvider provider, string? apiKey, string? model)
    {
        _keyValueService.SetValue(ProviderKey, provider.ToString());
        _keyValueService.SetValue(ModelKey, model ?? string.Empty);

        if (apiKey is not null)
        {
            _keyValueService.SetValue(ApiKeyKey, apiKey.Length == 0 ? string.Empty : _protector.Protect(apiKey));
        }
    }

    private string? TryUnprotect(string? protectedValue)
    {
        if (string.IsNullOrEmpty(protectedValue))
        {
            return null;
        }

        try
        {
            return _protector.Unprotect(protectedValue);
        }
        catch (CryptographicException)
        {
            // Data protection keys rotated/lost (e.g. moved to a new machine without a shared key
            // ring) - treat as "no key configured" rather than throwing, since a scan/check
            // should degrade gracefully rather than fail outright.
            return null;
        }
    }
}
