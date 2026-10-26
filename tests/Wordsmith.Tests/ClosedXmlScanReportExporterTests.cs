using ClosedXML.Excel;
using Wordsmith.Models;
using Wordsmith.Services;
using Xunit;

namespace Wordsmith.Tests;

public class ClosedXmlScanReportExporterTests
{
    private static GrammarIssueDto Issue(string source, string issueType, string text = "teh", string message = "A message") => new()
    {
        PropertyAlias = "body",
        IssueType = issueType,
        Source = source,
        Message = message,
        OriginalText = text,
        Suggestions = ["the"],
        Offset = 0,
        Length = text.Length
    };

    private static ScanResultDto Report(params GrammarIssueDto[] issues) => ReportFor("About Us", issues);

    private static ScanResultDto ReportFor(string pageName, params GrammarIssueDto[] issues) => new()
    {
        Id = Guid.NewGuid(),
        ScannedUtc = new DateTime(2026, 10, 7, 13, 10, 31, DateTimeKind.Utc),
        NodesScanned = 4,
        PropertiesChecked = 8,
        TotalIssues = issues.Length,
        Pages =
        [
            new PageScanResultDto
            {
                NodeId = Guid.NewGuid(),
                Name = pageName,
                ContentTypeAlias = "page",
                Url = "/",
                EditPath = "/",
                Issues = issues
            }
        ]
    };

    private static XLWorkbook Open(byte[] bytes) => new(new MemoryStream(bytes));

    private static int Argb(XLColor color) => color.Color.ToArgb();

    [Fact]
    public void Export_HasSummaryAndIssuesSheets()
    {
        using var workbook = Open(new ClosedXmlScanReportExporter().Export(Report(Issue("Hunspell", "spelling"))));

        Assert.Equal(["Summary", "Issues"], workbook.Worksheets.Select(w => w.Name));
    }

    [Fact]
    public void IssuesSheet_HasStyledFrozenFilteredHeader()
    {
        using var workbook = Open(new ClosedXmlScanReportExporter().Export(Report(Issue("Hunspell", "spelling"))));
        var sheet = workbook.Worksheet("Issues");

        var header = sheet.Cell(1, 1);
        Assert.Equal("Report Date Time", header.GetString());
        Assert.True(header.Style.Font.Bold);
        Assert.Equal(Argb(ClosedXmlScanReportExporter.HeaderFill), Argb(header.Style.Fill.BackgroundColor));
        Assert.Equal(Argb(ClosedXmlScanReportExporter.HeaderText), Argb(header.Style.Font.FontColor));
        Assert.Equal(1, sheet.SheetView.SplitRow);
        Assert.True(sheet.AutoFilter.IsEnabled);
    }

    [Fact]
    public void IssuesSheet_ColourCodesSourceAndIssueType()
    {
        using var workbook = Open(new ClosedXmlScanReportExporter().Export(Report(
            Issue("Hunspell", "spelling"),
            Issue("Umbraco.AI", "grammar"),
            Issue("Umbraco.AI", "style"))));
        var sheet = workbook.Worksheet("Issues");

        Assert.Equal(Argb(ClosedXmlScanReportExporter.SpellingFill), Argb(sheet.Cell(2, 6).Style.Fill.BackgroundColor));
        Assert.Equal(Argb(ClosedXmlScanReportExporter.SpellingFill), Argb(sheet.Cell(2, 7).Style.Fill.BackgroundColor));
        Assert.Equal(Argb(ClosedXmlScanReportExporter.GrammarFill), Argb(sheet.Cell(3, 6).Style.Fill.BackgroundColor));
        Assert.Equal(Argb(ClosedXmlScanReportExporter.GrammarFill), Argb(sheet.Cell(3, 7).Style.Fill.BackgroundColor));
        Assert.Equal(Argb(ClosedXmlScanReportExporter.StyleFill), Argb(sheet.Cell(4, 7).Style.Fill.BackgroundColor));
    }

    [Fact]
    public void IssuesSheet_WrapsLongMessagesAndCapsColumnWidth()
    {
        string longMessage = string.Join(' ', Enumerable.Repeat("This is a very long explanation of the issue.", 20));
        using var workbook = Open(new ClosedXmlScanReportExporter().Export(Report(Issue("Umbraco.AI", "grammar", message: longMessage))));
        var sheet = workbook.Worksheet("Issues");

        Assert.True(sheet.Cell(2, 8).Style.Alignment.WrapText);
        Assert.True(sheet.Column(8).Width <= 62);
    }

    [Fact]
    public void IssuesSheet_WritesOneRowPerIssueWithTheContent()
    {
        using var workbook = Open(new ClosedXmlScanReportExporter().Export(Report(
            Issue("Hunspell", "spelling", "compnay"),
            Issue("Hunspell", "spelling", "servcie"))));
        var sheet = workbook.Worksheet("Issues");

        Assert.Equal(3, sheet.LastRowUsed()!.RowNumber());
        Assert.Equal("compnay", sheet.Cell(2, 9).GetString());
        Assert.Equal("servcie", sheet.Cell(3, 9).GetString());
        Assert.Equal("the", sheet.Cell(2, 10).GetString());
    }

    [Fact]
    public void SummarySheet_ShowsTotalsAndAStyledPagesTable()
    {
        using var workbook = Open(new ClosedXmlScanReportExporter().Export(Report(Issue("Hunspell", "spelling"))));
        var sheet = workbook.Worksheet("Summary");

        Assert.Equal("Wordsmith Scan Report", sheet.Cell(1, 1).GetString());
        Assert.True(sheet.Cell(1, 1).Style.Font.Bold);

        var pagesHeader = sheet.CellsUsed().Single(c => c.GetString() == "Page Name");
        Assert.Equal(Argb(ClosedXmlScanReportExporter.HeaderFill), Argb(pagesHeader.Style.Fill.BackgroundColor));

        var pageRow = sheet.Cell(pagesHeader.Address.RowNumber + 1, 1);
        Assert.Equal("About Us", pageRow.GetString());
    }

    [Fact]
    public void SummarySheet_ListsWarningsWhenPresent()
    {
        var report = Report(Issue("Hunspell", "spelling"));
        report.Warnings = ["Skipped grammar check for Careers."];

        using var workbook = Open(new ClosedXmlScanReportExporter().Export(report));
        var sheet = workbook.Worksheet("Summary");

        Assert.Contains(sheet.CellsUsed(), c => c.GetString() == "Skipped grammar check for Careers.");
        Assert.DoesNotContain(sheet.CellsUsed(), c => c.GetString() == "No warnings");
    }

    [Fact]
    public void Export_WithNoIssues_StillProducesAValidWorkbook()
    {
        using var workbook = Open(new ClosedXmlScanReportExporter().Export(Report()));

        Assert.Equal(2, workbook.Worksheets.Count);
        Assert.Equal("Report Date Time", workbook.Worksheet("Issues").Cell(1, 1).GetString());
    }

    [Fact]
    public void ScannedAt_IncludesTheUtcOffset()
    {
        using var workbook = Open(new ClosedXmlScanReportExporter().Export(Report(Issue("Hunspell", "spelling"))));
        var scannedAt = workbook.Worksheet("Summary").CellsUsed().First(c => c.GetString() == "Scanned At").CellRight().GetString();

        Assert.Matches(@"^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} [+-]\d{2}:\d{2}$", scannedAt);
    }

    [Fact]
    public void LongValues_WrapRatherThanBeingClippedByTheWidthCap()
    {
        string longName = string.Join(' ', Enumerable.Repeat("Quarterly results announcement", 8));
        string longProperty = "blockList/contentData/item[3]/properties/" + new string('x', 100);
        var issue = Issue("Hunspell", "spelling");
        var report = ReportFor(longName, new GrammarIssueDto
        {
            PropertyAlias = longProperty,
            IssueType = issue.IssueType,
            Source = issue.Source,
            Message = issue.Message,
            OriginalText = issue.OriginalText,
            Suggestions = issue.Suggestions
        });

        using var workbook = Open(new ClosedXmlScanReportExporter().Export(report));

        // The Issues sheet: page name (C) and property (E) were not wrapped before, so the cap clipped them.
        var issues = workbook.Worksheet("Issues");
        foreach (int column in new[] { 3, 5 })
        {
            Assert.True(issues.Cell(2, column).Style.Alignment.WrapText, $"column {column} should wrap");
            Assert.True(issues.Column(column).Width <= 62, $"column {column} should be capped");
        }

        Assert.True(issues.Row(2).Height >= 45, "the row should be tall enough for the wrapped values");

        // The Summary pages table has the same problem with the page name.
        var summary = workbook.Worksheet("Summary");
        var pageCell = summary.CellsUsed().Single(c => c.GetString() == longName);
        Assert.True(pageCell.Style.Alignment.WrapText);
        Assert.True(pageCell.WorksheetRow().Height >= 45);
    }

    [Fact]
    public void LongWarnings_GetARowHeightThatFitsTheirText()
    {
        string longWarning = "Skipped grammar check for Careers (1234)/bodyText: " + new string('a', 400);
        string multiLine = "First line\nSecond line\nThird line"; // Excel stores a plain \n for a line break
        var report = Report(Issue("Hunspell", "spelling"));
        report.Warnings = [longWarning, multiLine, "Short warning"];

        using var workbook = Open(new ClosedXmlScanReportExporter().Export(report));
        var sheet = workbook.Worksheet("Summary");

        double HeightOf(string text) => sheet.CellsUsed().Single(c => c.GetString() == text).WorksheetRow().Height;

        Assert.True(HeightOf(longWarning) >= 45, "a 450-character warning needs several lines");
        Assert.True(HeightOf(multiLine) >= 45, "explicit line breaks each need a line");
        Assert.True(HeightOf("Short warning") < 20, "a short warning stays a single line");
    }

    [Fact]
    public void LongWarning_DoesNotStretchTheLabelColumn()
    {
        var report = Report(Issue("Hunspell", "spelling"));
        report.Warnings = [new string('a', 500)];

        using var workbook = Open(new ClosedXmlScanReportExporter().Export(report));

        Assert.True(workbook.Worksheet("Summary").Column(1).Width < 40);
    }

    [Theory]
    [InlineData("", 30, 1)]
    [InlineData("short", 30, 1)]
    [InlineData("exactly thirty characters long!", 30, 2)]
    [InlineData("0123456789012345678901234567890123456789012345678901234567890123456789", 30, 3)]
    [InlineData("one\ntwo\nthree", 30, 3)]
    [InlineData("one\r\ntwo", 30, 2)]
    public void CountLines_EstimatesWrappedLines(string text, double width, int expected)
    {
        Assert.Equal(expected, ClosedXmlScanReportExporter.CountLines(text, width));
    }
}
