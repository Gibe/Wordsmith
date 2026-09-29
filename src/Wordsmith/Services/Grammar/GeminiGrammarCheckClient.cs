using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Wordsmith.Models;
using Wordsmith.Options;

namespace Wordsmith.Services.Grammar;

/// <summary>
/// Grammar check client backed by the Google Gemini generateContent API.
/// Intended to be registered via <c>AddHttpClient&lt;GeminiGrammarCheckClient&gt;()</c>.
/// </summary>
public sealed class GeminiGrammarCheckClient : IGrammarCheckClient
{
    private const string ProviderName = "Gemini";

    private readonly HttpClient _httpClient;
    private readonly IGrammarProviderSettingsProvider _settingsProvider;
    private readonly ILogger<GeminiGrammarCheckClient> _logger;

    private static readonly JsonSerializerOptions IssueDeserializeOptions = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    public GeminiGrammarCheckClient(
        HttpClient httpClient,
        IOptions<GrammarProviderOptions> options,
        IGrammarProviderSettingsProvider settingsProvider,
        ILogger<GeminiGrammarCheckClient> logger)
    {
        _httpClient = httpClient;
        _settingsProvider = settingsProvider;
        _logger = logger;
        _httpClient.Timeout = TimeSpan.FromSeconds(options.Value.TimeoutSeconds);
    }

    public async Task<IReadOnlyList<GrammarIssueDto>> CheckAsync(string text, string language, CancellationToken ct = default)
    {
        // Read fresh on every call (not cached at construction) so a settings change made via
        // the backoffice UI takes effect immediately, without an app restart.
        var opts = _settingsProvider.GetEffective();
        var model = opts.ResolvedModel;
        var url = $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={Uri.EscapeDataString(opts.ApiKey ?? string.Empty)}";

        var prompt = BuildPrompt(text, language);

        var requestBody = new GeminiRequest
        {
            Contents =
            [
                new GeminiContent
                {
                    Parts = [new GeminiPart { Text = prompt }],
                },
            ],
        };

        HttpResponseMessage response;
        try
        {
            response = await _httpClient.PostAsJsonAsync(url, requestBody, ct);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            throw new GrammarProviderException(ProviderName, "Failed to call Gemini generateContent API.", ex);
        }

        if (!response.IsSuccessStatusCode)
        {
            var body = await SafeReadAsStringAsync(response, ct);
            throw new GrammarProviderException(ProviderName, $"Gemini API returned {(int)response.StatusCode}: {body}");
        }

        try
        {
            var parsed = await response.Content.ReadFromJsonAsync<GeminiResponse>(cancellationToken: ct);
            var rawText = parsed?.Candidates?.FirstOrDefault()?.Content?.Parts?.FirstOrDefault()?.Text;
            if (string.IsNullOrWhiteSpace(rawText))
            {
                throw new GrammarResponseFormatException(ProviderName, "Gemini response contained no candidate text.");
            }

            var jsonArray = GrammarJsonUtils.StripCodeFences(rawText);
            var rawIssues = JsonSerializer.Deserialize<List<ProviderIssueJson>>(jsonArray, IssueDeserializeOptions)
                ?? [];

            return rawIssues.Select(i => i.ToDto(text, ProviderName)).ToList();
        }
        catch (JsonException ex)
        {
            throw new GrammarResponseFormatException(ProviderName, "Failed to parse Gemini response as JSON.", ex);
        }
    }

    private static string BuildPrompt(string text, string language) =>
        $"""
        You are a grammar and style checker. Analyze the following text, written in "{language}",
        and return ONLY a JSON array (no markdown, no commentary) of issues found. Each element must be an
        object with exactly these fields:
        - "originalText": string, the EXACT, VERBATIM substring from the original text that the issue
          applies to — copy it character-for-character, do not paraphrase, summarize, or fix it. Keep it
          as short as possible (usually just the single word or short phrase that is wrong).
        - "offset": integer, best-effort 0-based character offset into the ORIGINAL text where
          "originalText" starts (used only as a fallback hint — it is fine if this is approximate)
        - "length": integer, number of characters "originalText" spans
        - "message": string, full description of the issue
        - "shortMessage": string, short category label
        - "suggestions": array of strings, suggested replacements
        - "issueType": string, one of "grammar", "style", "punctuation", "spelling"

        If there are no issues, return an empty array: [].

        Text to check:
        ---
        {text}
        ---
        """;

    private static async Task<string> SafeReadAsStringAsync(HttpResponseMessage response, CancellationToken ct)
    {
        try
        {
            return await response.Content.ReadAsStringAsync(ct);
        }
        catch
        {
            return string.Empty;
        }
    }

    private sealed class GeminiRequest
    {
        [JsonPropertyName("contents")]
        public List<GeminiContent> Contents { get; set; } = [];
    }

    private sealed class GeminiContent
    {
        [JsonPropertyName("parts")]
        public List<GeminiPart> Parts { get; set; } = [];
    }

    private sealed class GeminiPart
    {
        [JsonPropertyName("text")]
        public string Text { get; set; } = string.Empty;
    }

    private sealed class GeminiResponse
    {
        [JsonPropertyName("candidates")]
        public List<GeminiCandidate>? Candidates { get; set; }
    }

    private sealed class GeminiCandidate
    {
        [JsonPropertyName("content")]
        public GeminiContent? Content { get; set; }
    }
}
