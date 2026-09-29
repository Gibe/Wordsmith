using System.Text.Json.Serialization;

namespace Wordsmith.Models;

/// <summary>
/// Lightweight summary of a persisted scan report, used for history listings. JSON property
/// names are pinned via <see cref="JsonPropertyNameAttribute"/> to match the frontend's
/// <c>ScanReportSummary</c> type (src/services/grammar-checker.types.ts).
/// </summary>
public sealed class ScanReportSummaryDto
{
    [JsonPropertyName("reportId")]
    public Guid Id { get; set; }

    [JsonPropertyName("createdAt")]
    public DateTime CreatedUtc { get; set; }

    [JsonPropertyName("totalNodesScanned")]
    public int NodesScanned { get; set; }

    [JsonPropertyName("totalPropertiesChecked")]
    public int PropertiesChecked { get; set; }

    public int TotalIssues { get; set; }

    public int PageCount { get; set; }

    public int WarningCount { get; set; }
}
