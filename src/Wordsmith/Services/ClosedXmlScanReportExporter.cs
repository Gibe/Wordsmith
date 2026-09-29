using ClosedXML.Excel;
using Wordsmith.Models;

namespace Wordsmith.Services;

public class ClosedXmlScanReportExporter : IScanReportExporter
{
    public byte[] Export(ScanResultDto report)
    {
        using XLWorkbook workbook = new();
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
        int row = 1;

        worksheet.Cell(row, 1).Value = "Wordsmith Scan Report";
        worksheet.Cell(row, 1).Style.Font.Bold = true;
        worksheet.Cell(row, 1).Style.Font.FontSize = 16;
        row += 2;

        worksheet.Cell(row, 1).Value = "Report ID";
        worksheet.Cell(row, 2).Value = report.Id?.ToString() ?? string.Empty;
        row++;
        worksheet.Cell(row, 1).Value = "Scanned At";
        worksheet.Cell(row, 2).Value = FormatLocal(report.ScannedUtc);
        row++;
        worksheet.Cell(row, 1).Value = "Pages With Issues";
        worksheet.Cell(row, 2).Value = report.Pages.Count;
        row++;
        worksheet.Cell(row, 1).Value = "Issues Found";
        worksheet.Cell(row, 2).Value = report.TotalIssues;
        row++;
        worksheet.Cell(row, 1).Value = "Nodes Scanned";
        worksheet.Cell(row, 2).Value = report.NodesScanned;
        row++;
        worksheet.Cell(row, 1).Value = "Fields Checked";
        worksheet.Cell(row, 2).Value = report.PropertiesChecked;
        row += 2;

        worksheet.Cell(row, 1).Value = "Warnings";
        worksheet.Cell(row, 1).Style.Font.Bold = true;
        row++;

        if (report.Warnings.Count == 0)
        {
            worksheet.Cell(row, 1).Value = "No warnings";
            row += 2;
        }
        else
        {
            foreach (string warning in report.Warnings)
            {
                worksheet.Cell(row, 1).Value = warning;
                row++;
            }

            row++;
        }

        worksheet.Cell(row, 1).Value = "Page Name";
        worksheet.Cell(row, 2).Value = "Page ID";
        worksheet.Cell(row, 3).Value = "Content Type";
        worksheet.Cell(row, 4).Value = "Issue Count";
        worksheet.Cell(row, 5).Value = "Url";
        worksheet.Range(row, 1, row, 5).Style.Font.Bold = true;
        row++;

        foreach (PageScanResultDto page in report.Pages)
        {
            worksheet.Cell(row, 1).Value = page.Name;
            worksheet.Cell(row, 2).Value = page.NodeId.ToString();
            worksheet.Cell(row, 3).Value = page.ContentTypeAlias;
            worksheet.Cell(row, 4).Value = page.IssueCount;
            worksheet.Cell(row, 5).Value = page.Url;
            row++;
        }

        worksheet.Columns().AdjustToContents();
    }

    private static void AddIssuesWorksheet(XLWorkbook workbook, ScanResultDto report)
    {
        var worksheet = workbook.Worksheets.Add("Issues");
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

        worksheet.Range(1, 1, 1, headers.Length).Style.Font.Bold = true;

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
                row++;
            }
        }

        worksheet.Columns().AdjustToContents();
    }

    /// <summary>Formats a UTC timestamp in the server's local time zone, for a friendlier export than raw UTC.</summary>
    private static string FormatLocal(DateTime utc) => utc.ToLocalTime().ToString("yyyy-MM-dd HH:mm:ss");
}
