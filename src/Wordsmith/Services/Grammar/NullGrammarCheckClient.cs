using Wordsmith.Models;

namespace Wordsmith.Services.Grammar;

/// <summary>
/// No-op grammar check client used when no provider is configured
/// (<see cref="Options.GrammarProvider.None"/>).
/// </summary>
public sealed class NullGrammarCheckClient : IGrammarCheckClient
{
    public Task<IReadOnlyList<GrammarIssueDto>> CheckAsync(string text, string language, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<GrammarIssueDto>>(Array.Empty<GrammarIssueDto>());
}
