namespace Wordsmith.Services.Grammar;

/// <summary>
/// Thrown when the HTTP call to a grammar-checking provider fails
/// (network error, timeout, or non-success status code).
/// </summary>
public sealed class GrammarProviderException : Exception
{
    public string Provider { get; }

    public GrammarProviderException(string provider, string message, Exception? inner = null)
        : base(message, inner)
    {
        Provider = provider;
    }
}

/// <summary>
/// Thrown when a grammar-checking provider's HTTP call succeeded, but the
/// response body could not be parsed into the expected JSON shape.
/// </summary>
public sealed class GrammarResponseFormatException : Exception
{
    public string Provider { get; }

    public GrammarResponseFormatException(string provider, string message, Exception? inner = null)
        : base(message, inner)
    {
        Provider = provider;
    }
}
