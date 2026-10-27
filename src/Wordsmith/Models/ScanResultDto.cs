using System.Text.Json.Serialization;

namespace Wordsmith.Models;

/// <summary>
/// Result of a content scan (single node, or the whole tree). JSON property names are pinned via
/// <see cref="JsonPropertyNameAttribute"/> to match the frontend's <c>ScanResult</c> type
/// (src/services/grammar-checker.types.ts) - the two were built in parallel and initially drifted
/// (e.g. Id vs reportId, ScannedUtc vs createdAt), which is what these attributes correct.
/// </summary>
public sealed class ScanResultDto
{
    /// <summary>Set once the scan has been persisted; null for an in-flight/unsaved result.</summary>
    [JsonPropertyName("reportId")]
    public Guid? Id { get; set; }

    [JsonPropertyName("createdAt")]
    public DateTime ScannedUtc { get; set; } = DateTime.UtcNow;

    public IReadOnlyList<PageScanResultDto> Pages { get; set; } = Array.Empty<PageScanResultDto>();

    public IReadOnlyList<string> Warnings { get; set; } = Array.Empty<string>();

    [JsonPropertyName("totalNodesScanned")]
    public int NodesScanned { get; set; }

    [JsonPropertyName("totalPropertiesChecked")]
    public int PropertiesChecked { get; set; }

    public int TotalIssues { get; set; }

    /// <summary>
    /// How many pages were actually rechecked when this report came from a "changes only" scan (the rest
    /// carried over from the report before it). Null for a full scan.
    /// </summary>
    [JsonPropertyName("nodesRechecked")]
    public int? NodesRechecked { get; set; }

    /// <summary>
    /// Pages where some check was skipped (the AI provider failed or timed out), so a "changes only" scan
    /// checks them again rather than carrying over a partial result.
    /// </summary>
    [JsonPropertyName("incompleteNodeIds")]
    public IReadOnlyList<Guid> IncompleteNodeIds { get; set; } = Array.Empty<Guid>();
}
