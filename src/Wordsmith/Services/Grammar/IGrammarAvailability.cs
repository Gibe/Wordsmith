using Microsoft.Extensions.Options;
using Umbraco.AI.Core.Profiles;
using Wordsmith.Options;

namespace Wordsmith.Services.Grammar;

/// <summary>Whether grammar and style checking has been set up, so a scan knows if it should attempt it.</summary>
public interface IGrammarAvailability
{
    Task<bool> IsConfiguredAsync(CancellationToken cancellationToken = default);
}

/// <summary>Grammar checking is set up when Umbraco.AI has a profile with the alias Wordsmith is configured to use.</summary>
public sealed class AiProfileGrammarAvailability(IAIProfileService profileService, IOptions<GrammarOptions> options)
    : IGrammarAvailability
{
    public async Task<bool> IsConfiguredAsync(CancellationToken cancellationToken = default)
        => await profileService.GetProfileByAliasAsync(options.Value.ProfileAlias, cancellationToken) is not null;
}
