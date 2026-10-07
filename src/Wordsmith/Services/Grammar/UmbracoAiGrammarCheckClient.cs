using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Umbraco.AI.Core.Chat;
using Wordsmith.Models;
using Wordsmith.Options;

namespace Wordsmith.Services.Grammar;

/// <summary>
/// Grammar/style checking via Umbraco.AI's <see cref="IAIChatService"/> - the sole
/// <see cref="IGrammarCheckClient"/> implementation. Provider/model/credentials are entirely an
/// admin concern, configured as a Connection + Profile in Umbraco.AI's own backoffice settings;
/// this class only needs to know which Profile alias to request (<see cref="GrammarOptions.ProfileAlias"/>).
/// </summary>
public sealed class UmbracoAiGrammarCheckClient : IGrammarCheckClient
{
    private const string ProviderName = "Umbraco.AI";
    private const string InlineChatAlias = "wordsmith-grammar-check";

    private static readonly JsonSerializerOptions IssueDeserializeOptions = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    private readonly IAIChatService _chatService;
    private readonly IOptions<GrammarOptions> _options;
    private readonly ILogger<UmbracoAiGrammarCheckClient> _logger;

    public UmbracoAiGrammarCheckClient(
        IAIChatService chatService,
        IOptions<GrammarOptions> options,
        ILogger<UmbracoAiGrammarCheckClient> logger)
    {
        _chatService = chatService;
        _options = options;
        _logger = logger;
    }

    public async Task<IReadOnlyList<GrammarIssueDto>> CheckAsync(string text, string language, CancellationToken ct = default)
    {
        string profileAlias = _options.Value.ProfileAlias;
        var messages = new List<ChatMessage>
        {
            new(ChatRole.System, BuildSystemPrompt(language)),
            new(ChatRole.User, text),
        };

        ChatResponse response;
        try
        {
            response = await _chatService.GetChatResponseAsync(
                chat => chat
                    .WithAlias(InlineChatAlias)
                    .WithProfile(profileAlias)
                    .WithOutputSchema(AIOutputSchema.FromType<GrammarCheckResponse>()),
                messages,
                ct);
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception ex)
        {
            throw new GrammarProviderException(
                ProviderName,
                $"Umbraco.AI chat request failed for profile '{profileAlias}'. Check that a Connection and a Profile aliased '{profileAlias}' are configured in Umbraco.AI's backoffice settings.",
                ex);
        }

        string rawText = response.Text;
        if (string.IsNullOrWhiteSpace(rawText))
        {
            throw new GrammarResponseFormatException(ProviderName, "Umbraco.AI returned an empty response.");
        }

        try
        {
            string json = GrammarJsonUtils.StripCodeFences(rawText);
            GrammarCheckResponse? parsed = JsonSerializer.Deserialize<GrammarCheckResponse>(json, IssueDeserializeOptions);
            List<ProviderIssueJson> rawIssues = parsed?.Issues ?? [];

            return rawIssues.Select(issue => issue.ToDto(text, ProviderName)).ToList();
        }
        catch (JsonException ex)
        {
            throw new GrammarResponseFormatException(ProviderName, "Failed to parse Umbraco.AI response as JSON.", ex);
        }
    }

    internal static string BuildSystemPrompt(string language) =>
        $"""
        You are a grammar and style checker. Analyze the given text, written in "{language}", and
        identify grammar, style, punctuation, and spelling issues. For each issue, report:
        - "originalText": the EXACT, VERBATIM substring from the text that the issue applies to -
          copy it character-for-character, do not paraphrase, summarize, or fix it. Keep it as
          short as possible (usually just the single word or short phrase that is wrong).
        - "offset": best-effort 0-based character offset into the text where "originalText"
          starts (used only as a fallback hint - approximate is fine).
        - "length": number of characters "originalText" spans.
        - "message": full description of the issue.
        - "shortMessage": short category label.
        - "suggestions": suggested replacements.
        - "issueType": one of "grammar", "style", "punctuation", "spelling".
        If there are no issues, return an empty list.

        If a style guide or brand voice guidelines have been provided to you (for example as
        context attached to this request), also report text that breaks them as "style" issues,
        and make the suggestions follow the guidelines. Otherwise do not invent style rules.
        """;

    /// <summary>The structured-output envelope requested via <c>WithOutputSchema</c>.</summary>
    private sealed class GrammarCheckResponse
    {
        [JsonPropertyName("issues")]
        public List<ProviderIssueJson> Issues { get; set; } = [];
    }
}
