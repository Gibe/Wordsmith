using Wordsmith.Models;

namespace Wordsmith.Services.Grammar;

/// <summary>
/// Client abstraction for checking a piece of text for grammar/style issues
/// using an external AI provider.
/// </summary>
public interface IGrammarCheckClient
{
    Task<IReadOnlyList<GrammarIssueDto>> CheckAsync(string text, string language, CancellationToken ct = default);
}
