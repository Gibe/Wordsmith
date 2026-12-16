namespace Wordsmith.Services;

/// <summary>
/// Works out which occurrence of an issue's text an issue is about, so a fix can later be applied to
/// the right one. An issue's offset is a position in a plain-text rendering of the field (tags
/// stripped, whitespace collapsed), which can't be mapped back to the stored markup; "the Nth time
/// this text appears" can be found in either.
/// </summary>
public static class IssueLocation
{
    /// <summary>
    /// The number of earlier occurrences of <paramref name="originalText"/> before <paramref name="offset"/>
    /// in <paramref name="fieldText"/> (0 if it is the first), counted so that occurrences may overlap.
    /// Returns null when the text at <paramref name="offset"/> isn't <paramref name="originalText"/> - an AI
    /// provider's offset is a best guess, and an issue we can't pin down must not be offered as a fix.
    /// </summary>
    public static int? OccurrenceIndexOf(string fieldText, string originalText, int offset)
    {
        if (originalText.Length == 0
            || offset < 0
            || offset + originalText.Length > fieldText.Length
            || string.CompareOrdinal(fieldText, offset, originalText, 0, originalText.Length) != 0)
        {
            return null;
        }

        int count = 0;
        int index = 0;
        while (true)
        {
            index = fieldText.IndexOf(originalText, index, StringComparison.Ordinal);
            if (index < 0 || index >= offset)
            {
                return count;
            }

            count++;
            index++;
        }
    }
}
