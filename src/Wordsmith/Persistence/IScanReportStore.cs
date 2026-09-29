using Wordsmith.Models;

namespace Wordsmith.Persistence;

/// <summary>
/// Persists scan reports (replaces the file-system-based store used in the prototype).
/// </summary>
public interface IScanReportStore
{
    /// <summary>Persists a scan result, assigning it an Id/CreatedUtc if it doesn't have one, and returns its summary.</summary>
    Task<ScanReportSummaryDto> SaveAsync(ScanResultDto result, CancellationToken ct = default);

    /// <summary>Lists all persisted reports (summary columns only), newest first.</summary>
    Task<IReadOnlyList<ScanReportSummaryDto>> GetHistoryAsync(CancellationToken ct = default);

    /// <summary>Fetches a full persisted report (including all pages/issues), or null if not found.</summary>
    Task<ScanResultDto?> GetAsync(Guid id, CancellationToken ct = default);
}
