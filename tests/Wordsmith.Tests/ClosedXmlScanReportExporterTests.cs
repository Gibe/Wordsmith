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

    private static ScanResultDto Report(params GrammarIssueDto[] issues) => new()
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
                Name = "About Us",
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
}
