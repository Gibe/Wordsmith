using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Umbraco.Cms.Core.Models.Membership;
using Umbraco.Cms.Core.Notifications;
using Umbraco.Cms.Core.Services;
using Wordsmith.Composers;
using Xunit;

namespace Wordsmith.Tests;

public class GrantAdministratorsWordsmithSectionTests
{
    private static readonly UmbracoApplicationStartedNotification Notification = new(isRestarting: false);

    private static (GrantAdministratorsWordsmithSection Handler, Mock<IUserGroupService> Service, Mock<IUserGroup> Group) Create(
        IEnumerable<string> allowedSections)
    {
        var group = new Mock<IUserGroup>();
        group.SetupGet(g => g.AllowedSections).Returns(allowedSections.ToList());

        var service = new Mock<IUserGroupService>();
        service.Setup(s => s.GetAsync(Umbraco.Cms.Core.Constants.Security.AdminGroupKey)).ReturnsAsync(group.Object);

        return (new GrantAdministratorsWordsmithSection(service.Object, NullLogger<GrantAdministratorsWordsmithSection>.Instance), service, group);
    }

    [Fact]
    public async Task AddsSectionToAdministratorsGroupWhenMissing()
    {
        var (handler, service, group) = Create(["content", "media"]);

        await handler.HandleAsync(Notification, CancellationToken.None);

        group.Verify(g => g.AddAllowedSection("Wordsmith.Section"), Times.Once);
        service.Verify(s => s.UpdateAsync(group.Object, It.IsAny<Guid>()), Times.Once);
    }

    [Fact]
    public async Task DoesNothingWhenSectionAlreadyGranted()
    {
        var (handler, service, group) = Create(["content", "Wordsmith.Section"]);

        await handler.HandleAsync(Notification, CancellationToken.None);

        group.Verify(g => g.AddAllowedSection(It.IsAny<string>()), Times.Never);
        service.Verify(s => s.UpdateAsync(It.IsAny<IUserGroup>(), It.IsAny<Guid>()), Times.Never);
    }

    [Fact]
    public async Task DoesNotThrowWhenTheUpdateFails()
    {
        var (handler, service, _) = Create(["content"]);
        service.Setup(s => s.UpdateAsync(It.IsAny<IUserGroup>(), It.IsAny<Guid>())).ThrowsAsync(new InvalidOperationException("boom"));

        await handler.HandleAsync(Notification, CancellationToken.None);
    }
}
