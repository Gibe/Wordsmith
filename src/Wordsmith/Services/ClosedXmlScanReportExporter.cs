using ClosedXML.Excel;
using Wordsmith.Models;

namespace Wordsmith.Services;

public class ClosedXmlScanReportExporter : IScanReportExporter
{
    // The palette mirrors the backoffice UI: Umbraco navy for headers, and the same soft red / blue /
    // green tints the dashboard uses for spelling / grammar / style issues.
    internal static readonly XLColor HeaderFill = XLColor.FromHtml("#1B264F");
    internal static readonly XLColor HeaderText = XLColor.White;
    internal static readonly XLColor LabelFill = XLColor.FromHtml("#EEF1F5");
    internal static readonly XLColor StripeFill = XLColor.FromHtml("#F7F9FB");
    internal static readonly XLColor BorderColor = XLColor.FromHtml("#D6DDE5");
    internal static readonly XLColor MutedText = XLColor.FromHtml("#53606C");
    internal static readonly XLColor WarningFill = XLColor.FromHtml("#FFF4D6");
    internal static readonly XLColor SpellingFill = XLColor.FromHtml("#FBE0E0");
    internal static readonly XLColor GrammarFill = XLColor.FromHtml("#E6F0FF");
    internal static readonly XLColor StyleFill = XLColor.FromHtml("#E9F8EF");
    internal static readonly XLColor OtherFill = XLColor.FromHtml("#EFF2F5");

    private const double MaxColumnWidth = 60;
    private const double LineHeight = 15;
    private const double DefaultColumnWidth = 8.43;

    // Warnings are merged across the summary table's five columns (A to E).
    private const int WarningSpanColumns = 5;

    public byte[] Export(ScanResultDto report)
    {
        using XLWorkbook workbook = new();
        workbook.Properties.Title = "Wordsmith Scan Report";
        workbook.Properties.Subject = "Spelling and grammar scan results";

        AddSummaryWorksheet(workbook, report);
        AddIssuesWorksheet(workbook, report);

        using MemoryStream stream = new();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }

    public string CreateFileName(ScanResultDto report)
    {
        string createdAt = report.ScannedUtc.ToString("yyyyMMdd-HHmmss");
        string reportId = report.Id?.ToString("N") ?? "latest";
        return $"wordsmith-report-{createdAt}-{reportId}.xlsx";
    }

    private static void AddSummaryWorksheet(XLWorkbook workbook, ScanResultDto report)
    {
        var worksheet = workbook.Worksheets.Add("Summary");
        worksheet.SetTabColor(HeaderFill);
        worksheet.ShowGridLines = false;
        int row = 1;
        List<(int Row, string Text)> warningRows = [];

        var title = worksheet.Cell(row, 1);
        title.Value = "Wordsmith Scan Report";
        title.Style.Font.Bold = true;
        title.Style.Font.FontSize = 20;
        title.Style.Font.FontColor = HeaderFill;
        worksheet.Range(row, 1, row, 5).Style.Border.BottomBorder = XLBorderStyleValues.Medium;
        worksheet.Range(row, 1, row, 5).Style.Border.BottomBorderColor = HeaderFill;
        worksheet.Row(row).Height = 30;
        row += 2;

        int detailsStart = row;
        AddDetail(worksheet, ref row, "Report ID", report.Id?.ToString() ?? string.Empty);
        AddDetail(worksheet, ref row, "Scanned At", FormatLocal(report.ScannedUtc));
        AddDetail(worksheet, ref row, "Pages With Issues", report.Pages.Count);
        AddDetail(worksheet, ref row, "Issues Found", report.TotalIssues);
        AddDetail(worksheet, ref row, "Nodes Scanned", report.NodesScanned);
        AddDetail(worksheet, ref row, "Fields Checked", report.PropertiesChecked);
        int detailsEnd = row - 1;
        StyleBox(worksheet.Range(detailsStart, 1, detailsEnd, 2));
        row++;

        StyleSectionHeading(worksheet.Cell(row, 1), "Warnings");
        row++;

        if (report.Warnings.Count == 0)
        {
            worksheet.Cell(row, 1).Value = "No warnings";
            worksheet.Cell(row, 1).Style.Font.FontColor = MutedText;
            worksheet.Cell(row, 1).Style.Font.Italic = true;
            row++;
        }
        else
        {
            int warningsStart = row;
            foreach (string warning in report.Warnings)
            {
                var cell = worksheet.Cell(row, 1);
                cell.Value = warning;
                worksheet.Range(row, 1, row, WarningSpanColumns).Merge();
                cell.Style.Alignment.WrapText = true;
                cell.Style.Alignment.Vertical = XLAlignmentVerticalValues.Top;
                warningRows.Add((row, warning));
                row++;
            }

            var warningsRange = worksheet.Range(warningsStart, 1, row - 1, 5);
            warningsRange.Style.Fill.BackgroundColor = WarningFill;
            StyleBox(warningsRange);
        }

        row++;
        StyleSectionHeading(worksheet.Cell(row, 1), "Pages");
        row++;

        int tableHeader = row;
        string[] headers = ["Page Name", "Page ID", "Content Type", "Issue Count", "Url"];
        for (int column = 0; column < headers.Length; column++)
        {
            worksheet.Cell(row, column + 1).Value = headers[column];
        }

        StyleHeaderRow(worksheet.Range(row, 1, row, headers.Length));
        row++;

        int tableBodyStart = row;
        foreach (PageScanResultDto page in report.Pages)
        {
            worksheet.Cell(row, 1).Value = page.Name;
            worksheet.Cell(row, 2).Value = page.NodeId.ToString();
            worksheet.Cell(row, 3).Value = page.ContentTypeAlias;
            worksheet.Cell(row, 4).Value = page.IssueCount;
            worksheet.Cell(row, 5).Value = page.Url;
            worksheet.Cell(row, 2).Style.Font.FontColor = MutedText;
            worksheet.Cell(row, 4).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            row++;
        }

        if (row > tableBodyStart)
        {
            StyleBody(worksheet.Range(tableBodyStart, 1, row - 1, headers.Length), tableBodyStart);
        }

        int tableEnd = Math.Max(row - 1, tableHeader);
        StyleBox(worksheet.Range(tableHeader, 1, tableEnd, headers.Length));

        // Size columns from the details block and the pages table only. The title overflows to the right
        // on its own, and a long merged warning must not widen the label column it starts in.
        FitColumns(worksheet, (detailsStart, detailsEnd), (tableHeader, tableEnd));

        // Excel never auto-sizes the height of a merged cell, so give each warning row the height its
        // text needs across the merged width. Page rows wrap, so size those the same way.
        double warningWidth = Enumerable.Range(1, WarningSpanColumns).Sum(column => worksheet.Column(column).Width);
        foreach ((int warningRow, string text) in warningRows)
        {
            SetRowHeight(worksheet.Row(warningRow), CountLines(text, warningWidth));
        }

        if (row > tableBodyStart)
        {
            FitRowHeights(worksheet, tableBodyStart, row - 1, headers.Length);
        }

        worksheet.PageSetup.PageOrientation = XLPageOrientation.Landscape;
        worksheet.PageSetup.FitToPages(1, 0);
    }

    private static void AddIssuesWorksheet(XLWorkbook workbook, ScanResultDto report)
    {
        var worksheet = workbook.Worksheets.Add("Issues");
        worksheet.SetTabColor(XLColor.FromHtml("#4A7FE7"));
        string scannedAt = FormatLocal(report.ScannedUtc);

        string[] headers =
        [
            "Report Date Time",
            "Page ID",
            "Page Name",
            "Content Type Alias",
            "Property",
            "Source",
            "Issue Type",
            "Message",
            "Original Text",
            "Top Suggestion"
        ];

        for (int column = 0; column < headers.Length; column++)
        {
            worksheet.Cell(1, column + 1).Value = headers[column];
        }

        StyleHeaderRow(worksheet.Range(1, 1, 1, headers.Length));
        worksheet.Row(1).Height = 24;

        int row = 2;
        foreach (PageScanResultDto page in report.Pages)
        {
            foreach (GrammarIssueDto issue in page.Issues)
            {
                worksheet.Cell(row, 1).Value = scannedAt;
                worksheet.Cell(row, 2).Value = page.NodeId.ToString();
                worksheet.Cell(row, 3).Value = page.Name;
                worksheet.Cell(row, 4).Value = page.ContentTypeAlias;
                worksheet.Cell(row, 5).Value = issue.PropertyAlias;
                worksheet.Cell(row, 6).Value = issue.Source;
                worksheet.Cell(row, 7).Value = issue.IssueType;
                worksheet.Cell(row, 8).Value = issue.Message;
                worksheet.Cell(row, 9).Value = issue.OriginalText;
                worksheet.Cell(row, 10).Value = issue.Suggestions.FirstOrDefault() ?? string.Empty;

                worksheet.Cell(row, 2).Style.Font.FontColor = MutedText;
                worksheet.Cell(row, 6).Style.Fill.BackgroundColor = SourceFill(issue.Source);
                worksheet.Cell(row, 7).Style.Fill.BackgroundColor = IssueTypeFill(issue.IssueType);
                row++;
            }
        }

        int lastRow = Math.Max(row - 1, 1);
        if (row > 2)
        {
            StyleBody(worksheet.Range(2, 1, lastRow, headers.Length), 2);

            // The Source and Issue Type cells carry their own colour, so give them centred text
            // and put them back after the zebra striping above.
            for (int r = 2; r <= lastRow; r++)
            {
                worksheet.Cell(r, 6).Style.Fill.BackgroundColor = SourceFill(worksheet.Cell(r, 6).GetString());
                worksheet.Cell(r, 7).Style.Fill.BackgroundColor = IssueTypeFill(worksheet.Cell(r, 7).GetString());
            }

            worksheet.Range(2, 6, lastRow, 7).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            StyleBox(worksheet.Range(1, 1, lastRow, headers.Length));
        }

        worksheet.Range(1, 1, lastRow, headers.Length).SetAutoFilter();
        worksheet.SheetView.FreezeRows(1);

        FitColumns(worksheet);
        if (row > 2)
        {
            FitRowHeights(worksheet, 2, lastRow, headers.Length);
        }

        worksheet.PageSetup.PageOrientation = XLPageOrientation.Landscape;
        worksheet.PageSetup.FitToPages(1, 0);
        worksheet.PageSetup.SetRowsToRepeatAtTop(1, 1);
    }

    private static void AddDetail(IXLWorksheet worksheet, ref int row, string label, XLCellValue value)
    {
        worksheet.Cell(row, 1).Value = label;
        worksheet.Cell(row, 1).Style.Font.Bold = true;
        worksheet.Cell(row, 1).Style.Fill.BackgroundColor = LabelFill;
        worksheet.Cell(row, 2).Value = value;
        worksheet.Cell(row, 2).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Left;
        row++;
    }

    private static void StyleSectionHeading(IXLCell cell, string text)
    {
        cell.Value = text;
        cell.Style.Font.Bold = true;
        cell.Style.Font.FontSize = 13;
        cell.Style.Font.FontColor = HeaderFill;
    }

    private static void StyleHeaderRow(IXLRange range)
    {
        range.Style.Font.Bold = true;
        range.Style.Font.FontColor = HeaderText;
        range.Style.Fill.BackgroundColor = HeaderFill;
        range.Style.Alignment.Vertical = XLAlignmentVerticalValues.Center;
    }

    /// <summary>
    /// Alternating row shading, with text aligned to the top so wrapped cells read cleanly. Every body
    /// cell wraps: columns are capped at <see cref="MaxColumnWidth"/>, so a long value (page name,
    /// property path, URL) has to wrap rather than be clipped by the cap.
    /// </summary>
    private static void StyleBody(IXLRange range, int firstRow)
    {
        range.Style.Alignment.Vertical = XLAlignmentVerticalValues.Top;
        range.Style.Alignment.WrapText = true;

        foreach (IXLRangeRow bodyRow in range.Rows())
        {
            if ((bodyRow.RowNumber() - firstRow) % 2 == 1)
            {
                bodyRow.Style.Fill.BackgroundColor = StripeFill;
            }
        }
    }

    private static void StyleBox(IXLRange range)
    {
        range.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
        range.Style.Border.OutsideBorderColor = BorderColor;
        range.Style.Border.InsideBorder = XLBorderStyleValues.Thin;
        range.Style.Border.InsideBorderColor = BorderColor;
    }

    /// <summary>Sizes columns to their content, but caps them so one long message can't make a sheet unreadably wide.</summary>
    private static void FitColumns(IXLWorksheet worksheet, params (int FirstRow, int LastRow)[] rowRanges)
    {
        foreach (IXLColumn column in worksheet.ColumnsUsed())
        {
            if (rowRanges.Length == 0)
            {
                column.AdjustToContents();
            }
            else
            {
                // Fit to each block of rows in turn and keep the widest.
                double widest = DefaultColumnWidth;
                foreach ((int firstRow, int lastRow) in rowRanges)
                {
                    column.AdjustToContents(firstRow, lastRow);
                    widest = Math.Max(widest, column.Width);
                }

                column.Width = widest;
            }

            column.Width = Math.Min(column.Width + 2, MaxColumnWidth);
        }
    }

    /// <summary>
    /// Gives each row in the range the height its tallest wrapped cell needs. Call this after the column
    /// widths are final, since how many lines a value takes depends on them. Single-line rows are left
    /// at the default height.
    /// </summary>
    private static void FitRowHeights(IXLWorksheet worksheet, int firstRow, int lastRow, int columnCount)
    {
        for (int row = firstRow; row <= lastRow; row++)
        {
            int lines = 1;
            for (int column = 1; column <= columnCount; column++)
            {
                lines = Math.Max(lines, CountLines(worksheet.Cell(row, column).GetString(), worksheet.Column(column).Width));
            }

            SetRowHeight(worksheet.Row(row), lines);
        }
    }

    private static void SetRowHeight(IXLRow row, int lines)
    {
        if (lines > 1)
        {
            row.Height = lines * LineHeight;
        }
    }

    /// <summary>
    /// Estimates how many lines wrapped text takes in a column of the given width (in Excel's character
    /// units), counting explicit line breaks. A slight overestimate is deliberate: a little spare height
    /// is better than clipped text.
    /// </summary>
    internal static int CountLines(string text, double columnWidth)
    {
        int charactersPerLine = Math.Max(1, (int)Math.Floor(columnWidth));
        int lines = 0;

        foreach (string paragraph in text.Replace("\r\n", "\n").Split('\n'))
        {
            lines += Math.Max(1, (int)Math.Ceiling(paragraph.Length / (double)charactersPerLine));
        }

        return Math.Max(1, lines);
    }

    internal static XLColor SourceFill(string source) => source switch
    {
        "Hunspell" => SpellingFill,
        "Umbraco.AI" => GrammarFill,
        _ => OtherFill,
    };

    internal static XLColor IssueTypeFill(string issueType) => issueType.ToLowerInvariant() switch
    {
        "spelling" => SpellingFill,
        "grammar" => GrammarFill,
        "style" => StyleFill,
        _ => OtherFill,
    };

    /// <summary>
    /// Formats a UTC timestamp in the server's local time zone, with its UTC offset so the cell is
    /// unambiguous, for a friendlier export than raw UTC.
    /// </summary>
    private static string FormatLocal(DateTime utc) => utc.ToLocalTime().ToString("yyyy-MM-dd HH:mm:ss zzz");
}
