using Microsoft.Extensions.DependencyInjection;
using Wordsmith.Options;

namespace Wordsmith.Services.Grammar;

/// <summary>
/// Resolves the <see cref="IGrammarCheckClient"/> to use, based on whichever provider is
/// currently in effect per <see cref="IGrammarProviderSettingsProvider"/> (backoffice-configured
/// settings, falling back to appsettings.json).
/// </summary>
public interface IGrammarProviderFactory
{
    IGrammarCheckClient GetClient();
}

/// <summary>
/// Falls back to <see cref="NullGrammarCheckClient"/> when no provider is configured, or when
/// no concrete <see cref="IGrammarCheckClient"/> is registered in the container.
/// </summary>
public sealed class GrammarProviderFactory : IGrammarProviderFactory
{
    private static readonly NullGrammarCheckClient NullClient = new();

    private readonly IServiceProvider _serviceProvider;
    private readonly IGrammarProviderSettingsProvider _settingsProvider;

    public GrammarProviderFactory(IServiceProvider serviceProvider, IGrammarProviderSettingsProvider settingsProvider)
    {
        _serviceProvider = serviceProvider;
        _settingsProvider = settingsProvider;
    }

    public IGrammarCheckClient GetClient()
    {
        GrammarProvider provider = _settingsProvider.GetEffective().Provider;
        if (provider == GrammarProvider.None)
        {
            return NullClient;
        }

        return _serviceProvider.GetKeyedService<IGrammarCheckClient>(provider) ?? NullClient;
    }
}
