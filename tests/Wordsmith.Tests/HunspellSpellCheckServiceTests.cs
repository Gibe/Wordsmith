using Microsoft.Extensions.Options;
using Moq;
using Wordsmith.Options;
using Wordsmith.Services.Spelling;
using Xunit;

namespace Wordsmith.Tests;

public class HunspellSpellCheckServiceTests
{
    private static HunspellSpellCheckService CreateService(IIgnoredWordStore? ignoredWords = null)
    {
        var options = Microsoft.Extensions.Options.Options.Create(new SpellingOptions());
        return new HunspellSpellCheckService(options, ignoredWords ?? new Mock<IIgnoredWordStore>().Object, hostEnvironment: null);
    }

    // These tests depend on the real en_GB/en_US .dic/.aff files bundled under
    // Wordsmith/Dictionaries/ being present relative to AppContext.BaseDirectory at test
    // run time (i.e. copied to the test project's output directory). If dictionaries
    // aren't found, the service degrades to returning no issues rather than throwing, so
    // these assertions would fail loudly rather than silently passing for the wrong reason.

    [Fact]
    public void Check_IgnoredWord_IsNotFlagged()
    {
        var ignored = new Mock<IIgnoredWordStore>();
        ignored.Setup(s => s.IsIgnored("sentnce")).Returns(true);
        var service = CreateService(ignored.Object);

        var issues = service.Check("This sentnce has a mistkae.", "en-GB").ToList();

        Assert.DoesNotContain(issues, i => i.Word == "sentnce");
        Assert.Contains(issues, i => i.Word == "mistkae");
    }

    [Fact]
    public void Check_KnownMisspelling_IsFlagged()
    {
        var service = CreateService();

        var issues = service.Check("This sentnce has a mistake.", "en-GB").ToList();

        Assert.Contains(issues, i => i.Word == "sentnce");
    }

    [Fact]
    public void Check_CorrectlySpelledText_ReturnsNoIssues()
    {
        var service = CreateService();

        var issues = service.Check("This sentence is spelled correctly.", "en-GB").ToList();

        Assert.Empty(issues);
    }

    [Fact]
    public void Check_EmptyText_ReturnsNoIssues()
    {
        var service = CreateService();

        var issues = service.Check("", "en-GB").ToList();

        Assert.Empty(issues);
    }

    [Fact]
    public void Check_UnknownCulture_FallsBackToDefault()
    {
        var service = CreateService();

        var issues = service.Check("This sentnce has a mistake.", "fr-FR").ToList();

        Assert.Contains(issues, i => i.Word == "sentnce");
    }
}
