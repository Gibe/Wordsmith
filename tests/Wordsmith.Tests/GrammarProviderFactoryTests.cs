using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Wordsmith.Options;
using Wordsmith.Services.Grammar;
using Xunit;

namespace Wordsmith.Tests;

public class GrammarProviderFactoryTests
{
    private sealed class StubGrammarCheckClient : IGrammarCheckClient
    {
        public Task<IReadOnlyList<Models.GrammarIssueDto>> CheckAsync(string text, string language, CancellationToken ct = default)
            => Task.FromResult<IReadOnlyList<Models.GrammarIssueDto>>([]);
    }

    private sealed class StubSettingsProvider(GrammarProviderOptions options) : IGrammarProviderSettingsProvider
    {
        public GrammarProviderOptions GetEffective() => options;
        public GrammarSettingsSource GetSource() => GrammarSettingsSource.Configuration;
    }

    private static (IServiceProvider Services, IGrammarProviderSettingsProvider Settings) BuildProvider(GrammarProvider configuredProvider)
    {
        var services = new ServiceCollection();
        services.AddKeyedSingleton<IGrammarCheckClient>(GrammarProvider.Gemini, (_, _) => new StubGrammarCheckClient());
        services.AddKeyedSingleton<IGrammarCheckClient, NullGrammarCheckClient>(GrammarProvider.None);

        var settings = new StubSettingsProvider(new GrammarProviderOptions { Provider = configuredProvider, ApiKey = "test-key" });

        return (services.BuildServiceProvider(), settings);
    }

    [Fact]
    public void GetClient_ProviderNone_ReturnsNullClient()
    {
        (IServiceProvider provider, IGrammarProviderSettingsProvider settings) = BuildProvider(GrammarProvider.None);
        var factory = new GrammarProviderFactory(provider, settings);

        IGrammarCheckClient client = factory.GetClient();

        Assert.IsType<NullGrammarCheckClient>(client);
    }

    [Fact]
    public void GetClient_ProviderConfigured_ResolvesKeyedClient()
    {
        (IServiceProvider provider, IGrammarProviderSettingsProvider settings) = BuildProvider(GrammarProvider.Gemini);
        var factory = new GrammarProviderFactory(provider, settings);

        IGrammarCheckClient client = factory.GetClient();

        Assert.IsType<StubGrammarCheckClient>(client);
    }

    [Fact]
    public void GetClient_ProviderConfiguredButNotRegistered_FallsBackToNullClient()
    {
        (IServiceProvider provider, IGrammarProviderSettingsProvider settings) = BuildProvider(GrammarProvider.OpenAi);
        var factory = new GrammarProviderFactory(provider, settings);

        IGrammarCheckClient client = factory.GetClient();

        Assert.IsType<NullGrammarCheckClient>(client);
    }

    [Fact]
    public void Validator_ProviderConfiguredWithoutApiKey_FailsValidation()
    {
        var validator = new GrammarProviderOptionsValidator();

        ValidateOptionsResult result = validator.Validate(null, new GrammarProviderOptions { Provider = GrammarProvider.Gemini, ApiKey = null });

        Assert.True(result.Failed);
    }

    [Fact]
    public void Validator_ProviderNone_SucceedsEvenWithoutApiKey()
    {
        var validator = new GrammarProviderOptionsValidator();

        ValidateOptionsResult result = validator.Validate(null, new GrammarProviderOptions { Provider = GrammarProvider.None, ApiKey = null });

        Assert.True(result.Succeeded);
    }
}
