using Microsoft.Extensions.Options;

namespace Wordsmith.Options;

/// <summary>
/// Identifies which AI provider should be used for grammar/style checking.
/// </summary>
public enum GrammarProvider
{
    None,
    Gemini,
    OpenAi,
    Anthropic,
}

/// <summary>
/// Configuration for the grammar-checking AI provider.
/// </summary>
public sealed class GrammarProviderOptions
{
    public GrammarProvider Provider { get; set; } = GrammarProvider.None;

    public string? ApiKey { get; set; }

    public string? Model { get; set; }

    public int TimeoutSeconds { get; set; } = 20;

    /// <summary>
    /// Minimum time to wait between consecutive calls to the grammar provider during a bulk
    /// content scan (the in-editor "check as you type" call is not throttled by this - only
    /// scans, which can otherwise fire many calls back-to-back and exceed a free-tier
    /// per-minute request cap). Defaults to 1 request per second, a conservative value that
    /// comfortably fits under every provider's free-tier limits reviewed for this package.
    /// </summary>
    public int ScanRequestIntervalMs { get; set; } = 1000;

    /// <summary>
    /// Resolves the model name to use: the explicitly configured <see cref="Model"/>,
    /// or a sensible per-provider default when not set.
    /// </summary>
    public string ResolvedModel => Model ?? Provider switch
    {
        GrammarProvider.Gemini => "gemini-3.5-flash-lite",
        GrammarProvider.OpenAi => "gpt-4o-mini",
        GrammarProvider.Anthropic => "claude-haiku-4-5",
        _ => string.Empty,
    };
}

/// <summary>
/// Validates <see cref="GrammarProviderOptions"/> on startup: when a provider other than
/// <see cref="GrammarProvider.None"/> is selected, an API key must be supplied.
/// Register with:
/// <code>
/// services.AddSingleton&lt;IValidateOptions&lt;GrammarProviderOptions&gt;, GrammarProviderOptionsValidator&gt;();
/// </code>
/// and call <c>.ValidateDataAnnotations().ValidateOnStart()</c> on the options builder.
/// </summary>
public sealed class GrammarProviderOptionsValidator : IValidateOptions<GrammarProviderOptions>
{
    public ValidateOptionsResult Validate(string? name, GrammarProviderOptions options)
    {
        if (options.Provider != GrammarProvider.None && string.IsNullOrWhiteSpace(options.ApiKey))
        {
            return ValidateOptionsResult.Fail(
                $"An ApiKey is required when GrammarProviderOptions.Provider is set to '{options.Provider}'.");
        }

        return ValidateOptionsResult.Success;
    }
}
