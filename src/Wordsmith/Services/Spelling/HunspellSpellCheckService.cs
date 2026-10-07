using System.Text.RegularExpressions;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using WeCantSpell.Hunspell;
using Wordsmith.Options;

namespace Wordsmith.Services.Spelling;

/// <summary>
/// Spell-checking service backed by Hunspell dictionaries, via WeCantSpell.Hunspell.
/// </summary>
public sealed class HunspellSpellCheckService : ISpellCheckService
{
    private static readonly Regex WordRegex = new(@"\b[\p{L}'’-]+\b", RegexOptions.Compiled);

    private readonly SpellingOptions _options;
    private readonly IIgnoredWordStore _ignoredWords;
    private readonly Lazy<IReadOnlyDictionary<string, WordList>> _wordLists;

    public HunspellSpellCheckService(IOptions<SpellingOptions> options, IIgnoredWordStore ignoredWords, IHostEnvironment? hostEnvironment = null)
    {
        _options = options.Value;
        _ignoredWords = ignoredWords;

        var dictionariesPath = ResolveDictionariesPath(hostEnvironment);
        _wordLists = new Lazy<IReadOnlyDictionary<string, WordList>>(() => LoadWordLists(dictionariesPath));
    }

    public IEnumerable<SpellingIssue> Check(string text, string? cultureOrLanguage)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            yield break;
        }

        var wordList = ResolveWordList(cultureOrLanguage);
        if (wordList is null)
        {
            yield break;
        }

        foreach (Match match in WordRegex.Matches(text))
        {
            var word = match.Value;

            // Skip very short "words" and anything that is purely numeric/punctuation.
            if (word.Length < 2 || word.All(c => !char.IsLetter(c)))
            {
                continue;
            }

            if (wordList.Check(word) || _ignoredWords.IsIgnored(word))
            {
                continue;
            }

            var suggestions = wordList
                .Suggest(word)
                .Take(_options.MaxSuggestions)
                .ToList();

            yield return new SpellingIssue(match.Index, word.Length, word, suggestions);
        }
    }

    private WordList? ResolveWordList(string? cultureOrLanguage)
    {
        var wordLists = _wordLists.Value;
        if (wordLists.Count == 0)
        {
            return null;
        }

        var key = NormaliseCultureKey(cultureOrLanguage);

        if (key is not null && wordLists.TryGetValue(key, out var matched))
        {
            return matched;
        }

        var defaultKey = NormaliseCultureKey(_options.DefaultCulture) ?? "en-gb";
        if (wordLists.TryGetValue(defaultKey, out var defaultList))
        {
            return defaultList;
        }

        return wordLists.Values.FirstOrDefault();
    }

    private static string? NormaliseCultureKey(string? cultureOrLanguage)
    {
        if (string.IsNullOrWhiteSpace(cultureOrLanguage))
        {
            return null;
        }

        var value = cultureOrLanguage.Trim().ToLowerInvariant();

        return value switch
        {
            "en" or "en-gb" or "en_gb" or "gb" => "en-gb",
            "en-us" or "en_us" or "us" => "en-us",
            _ => value.Replace('_', '-'),
        };
    }

    private IReadOnlyDictionary<string, WordList> LoadWordLists(string dictionariesPath)
    {
        var result = new Dictionary<string, WordList>();

        TryLoad(result, "en-gb", Path.Combine(dictionariesPath, "en_GB.dic"), Path.Combine(dictionariesPath, "en_GB.aff"));
        TryLoad(result, "en-us", Path.Combine(dictionariesPath, "en_US.dic"), Path.Combine(dictionariesPath, "en_US.aff"));

        return result;
    }

    private static void TryLoad(IDictionary<string, WordList> result, string key, string dicPath, string affPath)
    {
        if (!File.Exists(dicPath) || !File.Exists(affPath))
        {
            return;
        }

        try
        {
            result[key] = WordList.CreateFromFiles(dicPath, affPath);
        }
        catch
        {
            // If a dictionary fails to load, spell-checking simply falls back to
            // whichever other culture(s) loaded successfully (or is skipped entirely).
        }
    }

    private static string ResolveDictionariesPath(IHostEnvironment? hostEnvironment)
    {
        if (hostEnvironment is not null && !string.IsNullOrWhiteSpace(hostEnvironment.ContentRootPath))
        {
            var contentRootCandidate = Path.Combine(hostEnvironment.ContentRootPath, "App_Plugins", "Wordsmith", "Dictionaries");
            if (Directory.Exists(contentRootCandidate))
            {
                return contentRootCandidate;
            }
        }

        return Path.Combine(AppContext.BaseDirectory, "Dictionaries");
    }
}
