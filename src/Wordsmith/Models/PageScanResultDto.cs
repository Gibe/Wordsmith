using System.Text.Json.Serialization;

namespace Wordsmith.Models;

/// <summary>
/// Scan results for a single content node. JSON property names are pinned via
/// <see cref="JsonPropertyNameAttribute"/> to match the frontend's <c>PageScanResult</c> type
/// (src/services/grammar-checker.types.ts) — the two were built in parallel and initially drifted
/// (e.g. NodeId vs pageId), which is what these attributes correct.
/// </summary>
public sealed class PageScanResultDto
{
    /// <summary>The content node's GUID key.</summary>
    [JsonPropertyName("pageId")]
    public Guid NodeId { get; set; }

    /// <summary>Alias for <see cref="NodeId"/>, kept for readability at call sites that prefer it.</summary>
    [JsonIgnore]
    public Guid ContentKey
    {
        get => NodeId;
        set => NodeId = value;
    }

    [JsonPropertyName("pageName")]
    public string Name { get; set; } = string.Empty;

    /// <summary>The node's public/front-end URL, when resolvable (null for unpublished content).</summary>
    public string? Url { get; set; }

    /// <summary>The backoffice edit URL for this node — what the dashboard's "Open node" link uses.</summary>
    public string EditPath { get; set; } = string.Empty;

    public string? ContentTypeAlias { get; set; }

    public IReadOnlyList<GrammarIssueDto> Issues { get; set; } = Array.Empty<GrammarIssueDto>();

    public int IssueCount => Issues.Count;
}
