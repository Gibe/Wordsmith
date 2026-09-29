using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Wordsmith.Models;
using Wordsmith.Options;

namespace Wordsmith.Services.Grammar;

/// <summary>
/// Grammar check client backed by the OpenAI Chat Completions API.
/// Intended to be registered via <c>AddHttpClient&lt;OpenAiGrammarCheckClient&gt;()</c>.
/// </summary>
public sealed class OpenAiGrammarCheckClient : IGrammarCheckClient
{
    private const string ProviderName = "OpenAi";
    private const string Endpoint = "https://api.openai.com/v1/chat/completions";

    private readonly HttpClient _httpClient;
    private readonly IGrammarProviderSettingsProvider _settingsProvider;
    private readonly ILogger<OpenAiGrammarCheckClient> _logger;

    private static readonly JsonSerializerOptions IssueDeserializeOptions = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    public OpenAiGrammarCheckClient(
        HttpClient httpClient,
        IOptions<GrammarProviderOptions> options,
        IGrammarProviderSettingsProvider settingsProvider,
        ILogger<OpenAiGrammarCheckClient> logger)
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

        var requestBody = new OpenAiRequest
        {
            Model = opts.ResolvedModel,
            Messages =
            [
                new OpenAiMessage { Role = "system", Content = BuildSystemPrompt(language) },
                new OpenAiMessage { Role = "user", Content = text },
            ],
            ResponseFormat = new OpenAiResponseFormat { Type = "json_object" },
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, Endpoint)
        {
            Content = JsonContent.Create(requestBody),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", opts.ApiKey);

        HttpResponseMessage response;
        try
        {
            response = await _httpClient.SendAsync(request, ct);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            throw new GrammarProviderException(ProviderName, "Failed to call OpenAI chat completions API.", ex);
        }

        if (!response.IsSuccessStatusCode)
        {
            var body = await SafeReadAsStringAsync(response, ct);
            throw new GrammarProviderException(ProviderName, $"OpenAI API returned {(int)response.StatusCode}: {body}");
        }

        try
        {
            var parsed = await response.Content.ReadFromJsonAsync<OpenAiResponse>(cancellationToken: ct);
            var rawContent = parsed?.Choices?.FirstOrDefault()?.Message?.Content;
            if (string.IsNullOrWhiteSpace(rawContent))
            {
                throw new GrammarResponseFormatException(ProviderName, "OpenAI response contained no message content.");
            }

            var wrapper = JsonSerializer.Deserialize<OpenAiIssuesWrapper>(
                GrammarJsonUtils.StripCodeFences(rawContent), IssueDeserializeOptions);

            var rawIssues = wrapper?.Issues ?? [];

            return rawIssues.Select(i => i.ToDto(text, ProviderName)).ToList();
        }
        catch (JsonException ex)
        {
            throw new GrammarResponseFormatException(ProviderName, "Failed to parse OpenAI response as JSON.", ex);
        }
    }

    private static string BuildSystemPrompt(string language) =>
        "You are a grammar and style checker. Analyze text written in \"" + language + "\" and return ONLY a " +
        "JSON object (no markdown, no commentary) of the shape {\"issues\": [...]}, where each element of " +
        "\"issues\" is an object with exactly these fields:\n" +
        "- \"originalText\": string, the EXACT, VERBATIM substring from the original text that the issue " +
        "applies to — copy it character-for-character, do not paraphrase, summarize, or fix it. Keep it as " +
        "short as possible (usually just the single word or short phrase that is wrong).\n" +
        "- \"offset\": integer, best-effort 0-based character offset into the ORIGINAL text where " +
        "\"originalText\" starts (used only as a fallback hint — it is fine if this is approximate)\n" +
        "- \"length\": integer, number of characters \"originalText\" spans\n" +
        "- \"message\": string, full description of the issue\n" +
        "- \"shortMessage\": string, short category label\n" +
        "- \"suggestions\": array of strings, suggested replacements\n" +
        "- \"issueType\": string, one of \"grammar\", \"style\", \"punctuation\", \"spelling\"\n" +
        "If there are no issues, return {\"issues\": []}.";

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

    private sealed class OpenAiRequest
    {
        [JsonPropertyName("model")]
        public string Model { get; set; } = string.Empty;

        [JsonPropertyName("messages")]
        public List<OpenAiMessage> Messages { get; set; } = [];

        [JsonPropertyName("response_format")]
        public OpenAiResponseFormat? ResponseFormat { get; set; }
    }

    private sealed class OpenAiMessage
    {
        [JsonPropertyName("role")]
        public string Role { get; set; } = string.Empty;

        [JsonPropertyName("content")]
        public string Content { get; set; } = string.Empty;
    }

    private sealed class OpenAiResponseFormat
    {
        [JsonPropertyName("type")]
        public string Type { get; set; } = "json_object";
    }

    private sealed class OpenAiResponse
    {
        [JsonPropertyName("choices")]
        public List<OpenAiChoice>? Choices { get; set; }
    }

    private sealed class OpenAiChoice
    {
        [JsonPropertyName("message")]
        public OpenAiMessage? Message { get; set; }
    }

    private sealed class OpenAiIssuesWrapper
    {
        [JsonPropertyName("issues")]
        public List<ProviderIssueJson>? Issues { get; set; }
    }
}
