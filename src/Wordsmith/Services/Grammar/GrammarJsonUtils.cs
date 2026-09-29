using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using Wordsmith.Models;

namespace Wordsmith.Services.Grammar;

/// <summary>
/// The raw shape each AI provider is instructed to return for a single grammar/style issue.
/// This is an intermediate parsing type — it is mapped onto the canonical
/// <see cref="GrammarIssueDto"/> (which carries additional required fields the LLM does not
/// produce, such as PropertyAlias/OriginalText) via <see cref="GrammarJsonUtils.ToDto"/>.
/// </summary>
internal sealed class ProviderIssueJson
{
    /// <summary>
    /// The exact, verbatim substring of the original text that the issue applies to (as quoted
    /// by the model). This is the primary way we locate the issue in the text — LLMs are
    /// unreliable at reporting precise character offsets, but reliably reproducing a short
    /// quoted snippet, so we search for this text rather than trusting <see cref="Offset"/>/
    /// <see cref="Length"/> directly.
    /// </summary>
    [JsonPropertyName("originalText")]
    public string? OriginalText { get; set; }

    [JsonPropertyName("offset")]
    public int Offset { get; set; }

    [JsonPropertyName("length")]
    public int Length { get; set; }

    [JsonPropertyName("message")]
    public string? Message { get; set; }

    [JsonPropertyName("shortMessage")]
    public string? ShortMessage { get; set; }

    [JsonPropertyName("suggestions")]
    public List<string>? Suggestions { get; set; }

    [JsonPropertyName("issueType")]
    public string? IssueType { get; set; }
}

/// <summary>
/// Small shared helpers for defensively extracting JSON from LLM text responses,
/// which frequently wrap the payload in markdown code fences.
/// </summary>
internal static partial class GrammarJsonUtils
{
    /// <summary>
    /// Maps a raw provider issue onto the canonical <see cref="GrammarIssueDto"/> and stamps
    /// <c>Source</c> with the provider's name. <c>PropertyAlias</c> is left blank — callers
    /// that check a specific Umbraco property should set it themselves.
    /// </summary>
    /// <remarks>
    /// LLMs are unreliable at reporting precise character offsets into the original text (the
    /// reported <c>offset</c>/<c>length</c> can drift, producing garbled substrings), but are
    /// reliable at quoting a short verbatim snippet. So the quoted <c>originalText</c> is used
    /// as the primary signal: we search for it in the text (starting near the reported offset,
    /// then anywhere) to find the real span. The reported offset/length are only used as a
    /// last-resort fallback when no quoted snippet was provided or it can't be found verbatim.
    /// </remarks>
    public static GrammarIssueDto ToDto(this ProviderIssueJson issue, string originalText, string source)
    {
        (int offset, int length, string snippet) = LocateSpan(issue, originalText);

        return new GrammarIssueDto
        {
            PropertyAlias = string.Empty,
            IssueType = issue.IssueType ?? "grammar",
            Source = source,
            Message = issue.Message ?? issue.ShortMessage ?? string.Empty,
            OriginalText = snippet,
            Suggestions = issue.Suggestions ?? [],
            Offset = offset,
            Length = length,
        };
    }

    private static (int Offset, int Length, string Snippet) LocateSpan(ProviderIssueJson issue, string originalText)
    {
        string? quoted = issue.OriginalText;
        if (!string.IsNullOrEmpty(quoted))
        {
            // Prefer a match close to the model's reported offset (in case the same snippet
            // appears more than once in the text), falling back to the first occurrence anywhere.
            int nearOffset = Math.Clamp(issue.Offset, 0, originalText.Length);
            int searchStart = Math.Max(0, nearOffset - quoted.Length);
            int found = originalText.IndexOf(quoted, searchStart, StringComparison.Ordinal);
            if (found < 0)
            {
                found = originalText.IndexOf(quoted, StringComparison.Ordinal);
            }

            if (found >= 0)
            {
                return (found, quoted.Length, quoted);
            }
        }

        // Fallback: trust the numeric offset/length, clamped to the text's bounds.
        var offset = Math.Clamp(issue.Offset, 0, originalText.Length);
        var maxLength = originalText.Length - offset;
        var length = Math.Clamp(issue.Length, 0, Math.Max(0, maxLength));
        var snippet = length > 0 ? originalText.Substring(offset, length) : string.Empty;
        return (offset, length, snippet);
    }

    /// <summary>
    /// Strips a leading/trailing ```json or ``` code fence (if present) and trims whitespace.
    /// </summary>
    public static string StripCodeFences(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return text;
        }

        var trimmed = text.Trim();
        var match = FencedBlockRegex().Match(trimmed);
        if (match.Success)
        {
            return match.Groups["body"].Value.Trim();
        }

        return trimmed;
    }

    [GeneratedRegex(@"^```(?:json)?\s*(?<body>[\s\S]*?)\s*```$", RegexOptions.IgnoreCase)]
    private static partial Regex FencedBlockRegex();
}
