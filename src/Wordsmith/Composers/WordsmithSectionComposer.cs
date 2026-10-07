using Microsoft.Extensions.Logging;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;
using Umbraco.Cms.Core.Events;
using Umbraco.Cms.Core.Models.Membership;
using Umbraco.Cms.Core.Notifications;
using Umbraco.Cms.Core.Services;

namespace Wordsmith.Composers;

public class WordsmithSectionComposer : IComposer
{
    public void Compose(IUmbracoBuilder builder)
        => builder.AddNotificationAsyncHandler<UmbracoApplicationStartedNotification, GrantAdministratorsWordsmithSection>();
}

/// <summary>
/// Gives the built-in Administrators group access to the Wordsmith section. Umbraco only shows a
/// custom section to user groups it has been explicitly granted to, so without this nobody would
/// see it until an admin found it under Users &gt; User Groups. Other groups still need granting
/// by hand; this only ever adds the section to Administrators, and does nothing once it's there.
/// </summary>
internal sealed class GrantAdministratorsWordsmithSection : INotificationAsyncHandler<UmbracoApplicationStartedNotification>
{
    internal const string SectionAlias = "Wordsmith.Section";

    private readonly IUserGroupService _userGroupService;
    private readonly ILogger<GrantAdministratorsWordsmithSection> _logger;

    public GrantAdministratorsWordsmithSection(
        IUserGroupService userGroupService,
        ILogger<GrantAdministratorsWordsmithSection> logger)
    {
        _userGroupService = userGroupService;
        _logger = logger;
    }

    public async Task HandleAsync(UmbracoApplicationStartedNotification notification, CancellationToken cancellationToken)
    {
        try
        {
            IUserGroup? group = await _userGroupService.GetAsync(Umbraco.Cms.Core.Constants.Security.AdminGroupKey);
            if (group is null || group.AllowedSections.Contains(SectionAlias))
            {
                return;
            }

            group.AddAllowedSection(SectionAlias);
            await _userGroupService.UpdateAsync(group, Umbraco.Cms.Core.Constants.Security.SuperUserKey);
        }
        catch (Exception exception)
        {
            // Not fatal: an admin can still grant the section from Users > User Groups.
            _logger.LogWarning(exception, "Could not grant the Administrators group access to the Wordsmith section.");
        }
    }
}
