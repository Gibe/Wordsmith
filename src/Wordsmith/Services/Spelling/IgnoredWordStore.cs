using System.Text.Json;
using Umbraco.Cms.Core.Services;

namespace Wordsmith.Services.Spelling;

/// <summary>
/// Stores the ignored-word list as a JSON array under a single <see cref="IKeyValueService"/> key,
/// so no migration or extra table is needed. The list is cached in memory for a short time so the
/// spell checker doesn't hit the database for every word; the short expiry lets other servers in a
/// load-balanced setup pick up changes.
/// </summary>
public sealed class IgnoredWordStore : IIgnoredWordStore
{
    internal const string KeyValueKey = "Wordsmith.IgnoredWords";

    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(1);

    private readonly IKeyValueService _keyValueService;
    private readonly object _lock = new();
    private HashSet<string>? _cache;
    private DateTime _cacheExpiresUtc;

    public IgnoredWordStore(IKeyValueService keyValueService)
    {
        _keyValueService = keyValueService;
    }

    public IReadOnlyList<string> GetAll()
    {
        lock (_lock)
        {
            return Load().OrderBy(word => word, StringComparer.OrdinalIgnoreCase).ToList();
        }
    }

    public bool IsIgnored(string word)
    {
        lock (_lock)
        {
            return Load().Contains(word.Trim());
        }
    }

    public bool Add(string word)
    {
        word = word.Trim();
        if (word.Length == 0)
        {
            return false;
        }

        lock (_lock)
        {
            // Re-read from the database so a concurrent change on another server isn't overwritten.
            HashSet<string> words = Read();
            if (!words.Add(word))
            {
                Store(words);
                return false;
            }

            Save(words);
            return true;
        }
    }

    public bool Remove(string word)
    {
        lock (_lock)
        {
            HashSet<string> words = Read();
            if (!words.Remove(word.Trim()))
            {
                Store(words);
                return false;
            }

            Save(words);
            return true;
        }
    }

    private HashSet<string> Load()
    {
        if (_cache is null || DateTime.UtcNow >= _cacheExpiresUtc)
        {
            Store(Read());
        }

        return _cache!;
    }

    private void Store(HashSet<string> words)
    {
        _cache = words;
        _cacheExpiresUtc = DateTime.UtcNow + CacheDuration;
    }

    private HashSet<string> Read()
    {
        HashSet<string> words = new(StringComparer.OrdinalIgnoreCase);

        string? json = _keyValueService.GetValue(KeyValueKey);
        if (string.IsNullOrWhiteSpace(json))
        {
            return words;
        }

        try
        {
            foreach (string word in JsonSerializer.Deserialize<string[]>(json) ?? [])
            {
                words.Add(word);
            }
        }
        catch (JsonException)
        {
            // A corrupt value shouldn't take spell checking down - treat it as an empty list.
        }

        return words;
    }

    private void Save(HashSet<string> words)
    {
        _keyValueService.SetValue(KeyValueKey, JsonSerializer.Serialize(words.OrderBy(w => w, StringComparer.OrdinalIgnoreCase)));
        Store(words);
    }
}
