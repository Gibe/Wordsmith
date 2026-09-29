using System.Net;
using System.Text.RegularExpressions;

namespace Wordsmith.Services;

public static partial class HtmlTextNormalizer
{
    public static string Normalize(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return string.Empty;
        }

        string withoutScripts = ScriptRegex().Replace(value, " ");
        string withoutStyles = StyleRegex().Replace(withoutScripts, " ");
        string withLineBreaks = BlockBoundaryRegex().Replace(withoutStyles, "\n");
        string withoutTags = HtmlTagRegex().Replace(withLineBreaks, " ");
        string decoded = WebUtility.HtmlDecode(withoutTags);
        string normalizedWhitespace = MultiWhitespaceRegex().Replace(decoded, " ");
        return normalizedWhitespace.Trim();
    }

    [GeneratedRegex(@"<script\b[^<]*(?:(?!</script>)<[^<]*)*</script>", RegexOptions.IgnoreCase)]
    private static partial Regex ScriptRegex();

    [GeneratedRegex(@"<style\b[^<]*(?:(?!</style>)<[^<]*)*</style>", RegexOptions.IgnoreCase)]
    private static partial Regex StyleRegex();

    [GeneratedRegex(@"</?(p|div|br|li|h[1-6]|tr|td|section|article|blockquote)[^>]*>", RegexOptions.IgnoreCase)]
    private static partial Regex BlockBoundaryRegex();

    [GeneratedRegex(@"<[^>]+>")]
    private static partial Regex HtmlTagRegex();

    [GeneratedRegex(@"\s+")]
    private static partial Regex MultiWhitespaceRegex();
}
