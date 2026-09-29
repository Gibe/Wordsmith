using Wordsmith.Models;

namespace Wordsmith.Services;

/// <summary>
/// Removes duplicate issues that arise when both the spelling engine (Hunspell) and the
/// configured grammar provider independently flag the same word/phrase - e.g. "servcie" flagged
/// both as a Hunspell spelling issue and as a Gemini "spelling"-type issue. Two issues are
/// considered duplicates when their spans overlap AND they report the same flagged text
/// (case-insensitive) - this avoids collapsing genuinely distinct issues that happen to overlap
/// (e.g. a spelling issue on one word inside a longer grammar issue spanning a whole phrase).
/// </summary>
internal static class GrammarIssueDeduplicator
{
    public static List<GrammarIssueDto> Deduplicate(IEnumerable<GrammarIssueDto> issues)
    {
        List<GrammarIssueDto> kept = [];

        foreach (GrammarIssueDto issue in issues)
        {
            bool isDuplicate = kept.Any(existing =>
                SpansOverlap(existing.Offset, existing.Length, issue.Offset, issue.Length) &&
                string.Equals(existing.OriginalText.Trim(), issue.OriginalText.Trim(), StringComparison.OrdinalIgnoreCase));

            if (!isDuplicate)
            {
                kept.Add(issue);
            }
        }

        return kept;
    }

    private static bool SpansOverlap(int aOffset, int aLength, int bOffset, int bLength)
    {
        int aEnd = aOffset + aLength;
        int bEnd = bOffset + bLength;
        return aOffset < bEnd && bOffset < aEnd;
    }
}
