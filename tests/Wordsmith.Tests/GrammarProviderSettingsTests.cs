using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Options;
using Umbraco.Cms.Core.Services;
using Wordsmith.Options;
using Wordsmith.Persistence;
using Wordsmith.Services.Grammar;
using Xunit;

namespace Wordsmith.Tests;

public class GrammarProviderSettingsTests
{
    /// <summary>In-memory stand-in for Umbraco's IKeyValueService (normally DB-backed).</summary>
    private sealed class InMemoryKeyValueService : IKeyValueService
    {
        private readonly Dictionary<string, string> _values = new();

        public string? GetValue(string key) => _values.GetValueOrDefault(key);

        public IReadOnlyDictionary<string, string?> FindByKeyPrefix(string keyPrefix) =>
            _values.Where(kv => kv.Key.StartsWith(keyPrefix, StringComparison.Ordinal))
                .ToDictionary(kv => kv.Key, kv => (string?)kv.Value);

        public void SetValue(string key, string value) => _values[key] = value;

        public void SetValue(string key, string originValue, string newValue)
        {
            if (_values.TryGetValue(key, out var current) && current == originValue)
            {
                _values[key] = newValue;
            }
        }

        public bool TrySetValue(string key, string originValue, string newValue)
        {
            if (_values.TryGetValue(key, out var current) && current == originValue)
            {
                _values[key] = newValue;
                return true;
            }

            return false;
        }
    }

    private static IDataProtectionProvider CreateDataProtectionProvider() =>
        DataProtectionProvider.Create("Wordsmith.Tests");

    private static GrammarProviderSettingsStore CreateStore() =>
        new(new InMemoryKeyValueService(), CreateDataProtectionProvider());

    [Fact]
    public void GetStoredSettings_NothingSaved_HasBeenConfiguredIsFalse()
    {
        var store = CreateStore();

        var stored = store.GetStoredSettings();

        Assert.False(stored.HasBeenConfigured);
        Assert.Null(stored.ApiKey);
    }

    [Fact]
    public void Save_ThenGetStoredSettings_RoundTripsProviderAndModel()
    {
        var store = CreateStore();

        store.Save(GrammarProvider.Gemini, "my-secret-key", "gemini-3.5-flash-lite");
        var stored = store.GetStoredSettings();

        Assert.True(stored.HasBeenConfigured);
        Assert.Equal(GrammarProvider.Gemini, stored.Provider);
        Assert.Equal("my-secret-key", stored.ApiKey);
        Assert.Equal("gemini-3.5-flash-lite", stored.Model);
    }

    [Fact]
    public void Save_ApiKeyIsEncryptedAtRest()
    {
        var keyValueService = new InMemoryKeyValueService();
        var store = new GrammarProviderSettingsStore(keyValueService, CreateDataProtectionProvider());

        store.Save(GrammarProvider.Gemini, "my-secret-key", null);

        string? rawStoredValue = keyValueService.GetValue("Wordsmith.GrammarProvider.ApiKeyProtected");
        Assert.NotNull(rawStoredValue);
        Assert.DoesNotContain("my-secret-key", rawStoredValue);
    }

    [Fact]
    public void Save_NullApiKey_LeavesExistingKeyUntouched()
    {
        var store = CreateStore();
        store.Save(GrammarProvider.Gemini, "original-key", "model-a");

        store.Save(GrammarProvider.Gemini, apiKey: null, model: "model-b");
        var stored = store.GetStoredSettings();

        Assert.Equal("original-key", stored.ApiKey);
        Assert.Equal("model-b", stored.Model);
    }

    [Fact]
    public void Save_EmptyApiKey_ClearsExistingKey()
    {
        var store = CreateStore();
        store.Save(GrammarProvider.Gemini, "original-key", null);

        store.Save(GrammarProvider.Gemini, apiKey: string.Empty, model: null);
        var stored = store.GetStoredSettings();

        Assert.Null(stored.ApiKey);
    }

    [Fact]
    public void SettingsProvider_NothingStored_FallsBackToConfiguredOptions()
    {
        var store = CreateStore();
        var configured = new TestOptionsMonitor(new GrammarProviderOptions { Provider = GrammarProvider.OpenAi, ApiKey = "config-key" });
        var provider = new GrammarProviderSettingsProvider(store, configured);

        var effective = provider.GetEffective();

        Assert.Equal(GrammarProvider.OpenAi, effective.Provider);
        Assert.Equal("config-key", effective.ApiKey);
        Assert.Equal(GrammarSettingsSource.Configuration, provider.GetSource());
    }

    [Fact]
    public void SettingsProvider_SomethingStored_OverridesConfiguredOptions()
    {
        var store = CreateStore();
        store.Save(GrammarProvider.Gemini, "db-key", "custom-model");
        var configured = new TestOptionsMonitor(new GrammarProviderOptions { Provider = GrammarProvider.OpenAi, ApiKey = "config-key", TimeoutSeconds = 42 });
        var provider = new GrammarProviderSettingsProvider(store, configured);

        var effective = provider.GetEffective();

        Assert.Equal(GrammarProvider.Gemini, effective.Provider);
        Assert.Equal("db-key", effective.ApiKey);
        Assert.Equal("custom-model", effective.Model);
        Assert.Equal(42, effective.TimeoutSeconds); // always sourced from appsettings
        Assert.Equal(GrammarSettingsSource.Database, provider.GetSource());
    }

    private sealed class TestOptionsMonitor(GrammarProviderOptions value) : IOptionsMonitor<GrammarProviderOptions>
    {
        public GrammarProviderOptions CurrentValue => value;
        public GrammarProviderOptions Get(string? name) => value;
        public IDisposable OnChange(Action<GrammarProviderOptions, string> listener) => new NoopDisposable();
        private sealed class NoopDisposable : IDisposable { public void Dispose() { } }
    }
}
