using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Wordsmith.Models;
using Wordsmith.Options;

namespace Wordsmith.Services.Grammar;

/// <summary>
/// Grammar check client backed by the Anthropic Messages API.
/// Intended to be registered via <c>AddHttpClient&lt;AnthropicGrammarCheckClient&gt;()</c>.
/// </summary>
public sealed class AnthropicGrammarCheckClient : IGrammarCheckClient
{
    private const string ProviderName = "Anthropic";
    private const string Endpoint = "https://api.anthropic.com/v1/messages";
    private const string AnthropicVersion = "2023-06-01";

    private readonly HttpClient _httpClient;
    private readonly IGrammarProviderSettingsProvider _settingsProvider;
    private readonly ILogger<AnthropicGrammarCheckClient> _logger;

    private static readonly JsonSerializerOptions IssueDeserializeOptions = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    public AnthropicGrammarCheckClient(
        HttpClient httpClient,
        IOptions<GrammarProviderOptions> options,
        IGrammarProviderSettingsProvider settingsProvider,
        ILogger<AnthropicGrammarCheckClient> logger)
    {
        _httpClient = httpClient;
        _settingsProvider = settingsProvider;
        _logger = logger;
        _httpClient.Timeout = TimeSpan.FromSeconds(options.Value.TimeoutSeconds);
    }

    public async Task<IReadOnlyList<GrammarIssueDto>> CheckAsync(string text, string language, CancellationToken ct = default)
    {
        // Read fresh on every call so a backoffice-configured settings change applies immediately.
        var opts = _settingsProvider.GetEffective();

        var requestBody = new AnthropicRequest
        {
            Model = opts.ResolvedModel,
            MaxTokens = 2048,
            Messages =
            [
                new AnthropicMessage { Role = "user", Content = BuildPrompt(text, language) },
            ],
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, Endpoint)
        {
            Content = JsonContent.Create(requestBody),
        };
        request.Headers.Add("x-api-key", opts.ApiKey);
        request.Headers.Add("anthropic-version", AnthropicVersion);

        HttpResponseMessage response;
        try
        {
            response = await _httpClient.SendAsync(request, ct);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            throw new GrammarProviderException(ProviderName, "Failed to call Anthropic messages API.", ex);
        }

        if (!response.IsSuccessStatusCode)
        {
            var body = await SafeReadAsStringAsync(response, ct);
            throw new GrammarProviderException(ProviderName, $"Anthropic API returned {(int)response.StatusCode}: {body}");
        }

        try
        {
            var parsed = await response.Content.ReadFromJsonAsync<AnthropicResponse>(cancellationToken: ct);
            var rawText = parsed?.Content?.FirstOrDefault()?.Text;
            if (string.IsNullOrWhiteSpace(rawText))
            {
                throw new GrammarResponseFormatException(ProviderName, "Anthropic response contained no content text.");
            }

            var jsonArray = GrammarJsonUtils.StripCodeFences(rawText);
            var rawIssues = JsonSerializer.Deserialize<List<ProviderIssueJson>>(jsonArray, IssueDeserializeOptions)
                ?? [];

            return rawIssues.Select(i => i.ToDto(text, ProviderName)).ToList();
        }
        catch (JsonException ex)
        {
            throw new GrammarResponseFormatException(ProviderName, "Failed to parse Anthropic response as JSON.", ex);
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

    private sealed class AnthropicRequest
    {
        [JsonPropertyName("model")]
        public string Model { get; set; } = string.Empty;

        [JsonPropertyName("max_tokens")]
        public int MaxTokens { get; set; }

        [JsonPropertyName("messages")]
        public List<AnthropicMessage> Messages { get; set; } = [];
    }

    private sealed class AnthropicMessage
    {
        [JsonPropertyName("role")]
        public string Role { get; set; } = string.Empty;

        [JsonPropertyName("content")]
        public string Content { get; set; } = string.Empty;
    }

    private sealed class AnthropicResponse
    {
        [JsonPropertyName("content")]
        public List<AnthropicContentBlock>? Content { get; set; }
    }

    private sealed class AnthropicContentBlock
    {
        [JsonPropertyName("type")]
        public string? Type { get; set; }

        [JsonPropertyName("text")]
        public string? Text { get; set; }
    }
}
