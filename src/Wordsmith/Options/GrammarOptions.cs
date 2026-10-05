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
}
