using Moq;
using Umbraco.Cms.Core.Services;
using Wordsmith.Services.Spelling;
using Xunit;

namespace Wordsmith.Tests;

public class IgnoredWordStoreTests
{
    private const string Key = "Wordsmith.IgnoredWords";

    // An in-memory stand-in for the key/value table, so Add/Remove round-trip realistically.
    private static (IgnoredWordStore Store, Mock<IKeyValueService> KeyValues) CreateStore(string? initialJson = null)
    {
        string? value = initialJson;
        var keyValues = new Mock<IKeyValueService>();
        keyValues.Setup(k => k.GetValue(Key)).Returns(() => value);
        keyValues.Setup(k => k.SetValue(Key, It.IsAny<string>())).Callback<string, string>((_, v) => value = v);
        return (new IgnoredWordStore(keyValues.Object), keyValues);
    }

    [Fact]
    public void GetAll_EmptyByDefault()
    {
        var (store, _) = CreateStore();

        Assert.Empty(store.GetAll());
    }

    [Fact]
    public void Add_PersistsAndIsCaseInsensitive()
    {
        var (store, keyValues) = CreateStore();

        Assert.True(store.Add("  Gibe "));

        Assert.True(store.IsIgnored("gibe"));
        Assert.True(store.IsIgnored("GIBE"));
        Assert.Equal(["Gibe"], store.GetAll());
        keyValues.Verify(k => k.SetValue(Key, It.IsAny<string>()), Times.Once);
    }

    [Fact]
    public void Add_DuplicateOrBlank_ReturnsFalseWithoutSaving()
    {
        var (store, keyValues) = CreateStore();
        store.Add("Umbraco");

        Assert.False(store.Add("umbraco"));
        Assert.False(store.Add("   "));

        keyValues.Verify(k => k.SetValue(Key, It.IsAny<string>()), Times.Once);
    }

    [Fact]
    public void Remove_DeletesWordCaseInsensitively()
    {
        var (store, _) = CreateStore();
        store.Add("Umbraco");

        Assert.True(store.Remove("UMBRACO"));

        Assert.False(store.IsIgnored("Umbraco"));
        Assert.False(store.Remove("Umbraco"));
    }

    [Fact]
    public void GetAll_ReadsExistingValueSorted()
    {
        var (store, _) = CreateStore("[\"zeta\",\"Alpha\"]");

        Assert.Equal(["Alpha", "zeta"], store.GetAll());
    }

    [Fact]
    public void CorruptStoredValue_IsTreatedAsEmpty()
    {
        var (store, _) = CreateStore("not json");

        Assert.Empty(store.GetAll());
        Assert.True(store.Add("word"));
    }
}
