using Microsoft.Extensions.AI;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using Umbraco.AI.Core.Chat;
using Umbraco.AI.Core.InlineChat;
using Umbraco.AI.Core.Providers.Errors;
using Wordsmith.Models;
using Wordsmith.Options;
using Wordsmith.Services.Grammar;
using Xunit;

namespace Wordsmith.Tests;

public class UmbracoAiGrammarCheckClientTests
{
    private static UmbracoAiGrammarCheckClient CreateClient(Mock<IAIChatService> chatService)
    {
        var options = Microsoft.Extensions.Options.Options.Create(new GrammarOptions { ProfileAlias = "wordsmith-grammar-check" });
        return new UmbracoAiGrammarCheckClient(chatService.Object, options, NullLogger<UmbracoAiGrammarCheckClient>.Instance);
    }

    private static ChatResponse TextResponse(string text) => new(new ChatMessage(ChatRole.Assistant, text));

    [Fact]
    public void SystemPrompt_NamesTheLanguageAndTellsTheModelToFollowAnyStyleGuide()
    {
        string prompt = UmbracoAiGrammarCheckClient.BuildSystemPrompt("en-GB");

        Assert.Contains("\"en-GB\"", prompt);
        Assert.Contains("style guide", prompt);
        Assert.Contains("do not invent style rules", prompt, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task CheckAsync_ValidJsonResponse_ReturnsMappedIssues()
    {
        var chatService = new Mock<IAIChatService>();
        chatService
            .Setup(s => s.GetChatResponseAsync(
                It.IsAny<Action<AIChatBuilder>>(),
                It.IsAny<IEnumerable<ChatMessage>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(TextResponse("""
                {"issues":[{"originalText":"teh","offset":0,"length":3,"message":"Typo","suggestions":["the"],"issueType":"spelling"}]}
                """));

        var client = CreateClient(chatService);

        IReadOnlyList<GrammarIssueDto> issues = await client.CheckAsync("teh cat sat", "en");

        Assert.Single(issues);
        Assert.Equal("teh", issues[0].OriginalText);
        Assert.Equal("Umbraco.AI", issues[0].Source);
        Assert.Equal("spelling", issues[0].IssueType);
        Assert.Equal("the", issues[0].Suggestions[0]);
    }

    [Fact]
    public async Task CheckAsync_ResponseWrappedInCodeFence_StillParses()
    {
        var chatService = new Mock<IAIChatService>();
        chatService
            .Setup(s => s.GetChatResponseAsync(
                It.IsAny<Action<AIChatBuilder>>(),
                It.IsAny<IEnumerable<ChatMessage>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(TextResponse("""
                ```json
                {"issues":[]}
                ```
                """));

        var client = CreateClient(chatService);

        IReadOnlyList<GrammarIssueDto> issues = await client.CheckAsync("Hello world", "en");

        Assert.Empty(issues);
    }

    [Fact]
    public async Task CheckAsync_MalformedJson_ThrowsGrammarResponseFormatException()
    {
        var chatService = new Mock<IAIChatService>();
        chatService
            .Setup(s => s.GetChatResponseAsync(
                It.IsAny<Action<AIChatBuilder>>(),
                It.IsAny<IEnumerable<ChatMessage>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(TextResponse("not json at all"));

        var client = CreateClient(chatService);

        await Assert.ThrowsAsync<GrammarResponseFormatException>(() => client.CheckAsync("Hello world", "en"));
    }

    [Fact]
    public async Task CheckAsync_EmptyResponseText_ThrowsGrammarResponseFormatException()
    {
        var chatService = new Mock<IAIChatService>();
        chatService
            .Setup(s => s.GetChatResponseAsync(
                It.IsAny<Action<AIChatBuilder>>(),
                It.IsAny<IEnumerable<ChatMessage>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(TextResponse(""));

        var client = CreateClient(chatService);

        await Assert.ThrowsAsync<GrammarResponseFormatException>(() => client.CheckAsync("Hello world", "en"));
    }

    private static async Task<GrammarProviderException> FailWith(Exception failure)
    {
        var chatService = new Mock<IAIChatService>();
        chatService
            .Setup(s => s.GetChatResponseAsync(
                It.IsAny<Action<AIChatBuilder>>(),
                It.IsAny<IEnumerable<ChatMessage>>(),
                It.IsAny<CancellationToken>()))
            .ThrowsAsync(failure);

        return await Assert.ThrowsAsync<GrammarProviderException>(() => CreateClient(chatService).CheckAsync("Hello world", "en"));
    }

    private static AIProviderException ProviderError(AIProviderErrorCategory category, string raw = "raw provider text")
        => new(new AIProviderErrorInfo(category, "Couldn't reach the AI service.", "503", raw));

    [Fact]
    public async Task CheckAsync_ProviderBusy_SaysSoAndCanBeRetried()
    {
        GrammarProviderException exception = await FailWith(
            ProviderError(AIProviderErrorCategory.Transient, "This model is currently experiencing high demand."));

        Assert.True(exception.IsTransient);
        Assert.Contains("high demand", exception.Message);
        Assert.DoesNotContain("Check that a Connection", exception.Message);
    }

    [Fact]
    public async Task CheckAsync_RateLimited_SaysSoAndCanBeRetried()
    {
        GrammarProviderException exception = await FailWith(ProviderError(AIProviderErrorCategory.RateLimited));

        Assert.True(exception.IsTransient);
        Assert.Contains("rate limit", exception.Message, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task CheckAsync_NetworkError_CanBeRetried()
    {
        GrammarProviderException exception = await FailWith(ProviderError(AIProviderErrorCategory.NetworkError));

        Assert.True(exception.IsTransient);
        Assert.Contains("reach", exception.Message, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task CheckAsync_CredentialsRejected_PointsAtTheKeyAndIsNotRetried()
    {
        GrammarProviderException exception = await FailWith(ProviderError(AIProviderErrorCategory.Authentication));

        Assert.False(exception.IsTransient);
        Assert.Contains("API key", exception.Message);
    }

    [Fact]
    public async Task CheckAsync_ProfileOrModelNotFound_NamesTheProfileAndIsNotRetried()
    {
        GrammarProviderException exception = await FailWith(ProviderError(AIProviderErrorCategory.NotFound));

        Assert.False(exception.IsTransient);
        Assert.Contains("wordsmith-grammar-check", exception.Message);
    }

    [Fact]
    public async Task CheckAsync_RequestRejected_ShowsWhatTheProviderSaid()
    {
        GrammarProviderException exception = await FailWith(
            ProviderError(AIProviderErrorCategory.InvalidRequest, "The prompt is too long."));

        Assert.False(exception.IsTransient);
        Assert.Contains("The prompt is too long.", exception.Message);
    }

    [Fact]
    public async Task CheckAsync_ProviderErrorWrappedInAnotherException_IsStillRecognised()
    {
        GrammarProviderException exception = await FailWith(
            new InvalidOperationException("outer", ProviderError(AIProviderErrorCategory.Transient, "Try again later.")));

        Assert.True(exception.IsTransient);
        Assert.Contains("Try again later.", exception.Message);
    }

    [Fact]
    public async Task CheckAsync_AFailureThatIsNotFromTheProvider_KeepsTheConfigurationHintAndIsNotRetried()
    {
        GrammarProviderException exception = await FailWith(new InvalidOperationException("No profile found."));

        Assert.False(exception.IsTransient);
        Assert.Contains("Check that a Connection", exception.Message);
        Assert.Contains("No profile found.", exception.Message);
    }

    [Fact]
    public async Task CheckAsync_ChatServiceThrows_WrapsInGrammarProviderException()
    {
        var chatService = new Mock<IAIChatService>();
        chatService
            .Setup(s => s.GetChatResponseAsync(
                It.IsAny<Action<AIChatBuilder>>(),
                It.IsAny<IEnumerable<ChatMessage>>(),
                It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("No profile found for alias 'wordsmith-grammar-check'."));

        var client = CreateClient(chatService);

        GrammarProviderException exception = await Assert.ThrowsAsync<GrammarProviderException>(
            () => client.CheckAsync("Hello world", "en"));

        Assert.Contains("wordsmith-grammar-check", exception.Message);
    }
}
