namespace Wordsmith.Options;

/// <summary>
/// Configuration for grammar/style checking via Umbraco.AI. Provider selection, model, and API
/// credentials are no longer Wordsmith's concern - those are configured once by an admin in
/// Umbraco.AI's own backoffice (a Connection + a Profile). The only thing Wordsmith itself needs
/// to know is which Profile to request.
/// </summary>
public sealed class GrammarOptions
{
    public const string SectionName = "Wordsmith:Grammar";

    /// <summary>
    /// The alias of the Umbraco.AI Profile to use for grammar/style checks. An admin creates a
    /// Profile with this alias (picking a Connection/model/temperature) in Umbraco.AI's backoffice
    /// settings. If no such Profile exists, grammar checking fails gracefully and scans fall back
    /// to spelling-only.
    /// </summary>
    public string ProfileAlias { get; set; } = "wordsmith-grammar-check";

    /// <summary>
    /// Minimum time to wait between consecutive calls to Umbraco.AI during a bulk content scan
    /// (the in-editor "check as you type" call is not throttled by this - only scans, which can
    /// otherwise fire many calls back-to-back and exceed whatever rate limit the admin's
    /// configured Connection is subject to). Defaults to 1 request per second.
    /// </summary>
    public int ScanRequestIntervalMs { get; set; } = 1000;

    /// <summary>
    /// How many grammar-provider calls a scan may have in flight at once. A scan makes one call per
    /// text field, and an AI call can take many seconds, so running a few at once is much faster than
    /// one after another. Calls are still started no closer together than
    /// <see cref="ScanRequestIntervalMs"/>. Set to 1 to run them strictly one at a time. Defaults to 4.
    /// </summary>
    public int ScanMaxConcurrency { get; set; } = 4;

    /// <summary>
    /// How long a scan waits for one grammar-provider call before giving up on that field and moving
    /// on (the field is reported as a warning and still gets its spelling check). It is a backstop for a
    /// request that has hung, not a speed limit: AI providers can legitimately take a minute or more on
    /// a busy day, so keep it generous. Defaults to 120 seconds; 0 means wait indefinitely.
    /// </summary>
    public int ScanRequestTimeoutSeconds { get; set; } = 120;

    /// <summary>
    /// How many times a scan tries a field again when the provider is busy or can't be reached for a moment
    /// (a "high demand" or rate limit response, say). Failures that won't fix themselves, like a wrong API key,
    /// are not retried. Defaults to 2; 0 turns retrying off.
    /// </summary>
    public int ScanRetryAttempts { get; set; } = 2;

    /// <summary>
    /// How long to wait before the first retry, in seconds. Each further retry waits twice as long as the one
    /// before. Defaults to 3.
    /// </summary>
    public int ScanRetryDelaySeconds { get; set; } = 3;
}
