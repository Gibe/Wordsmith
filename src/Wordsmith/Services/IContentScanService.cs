using Wordsmith.Models;

namespace Wordsmith.Services;

public interface IContentScanService
{
    /// <param name="progress">Optional sink told how many text fields have been checked so far.</param>
    Task<ScanResultDto> ScanAsync(IProgress<ScanProgress>? progress = null, CancellationToken cancellationToken = default);

    /// <summary>
    /// Scans only the pages edited since <paramref name="previous"/> was made (plus any it couldn't fully
    /// check), and carries the rest of that report's issues over. The result is a complete report, so it can
    /// be the starting point for the next one.
    /// </summary>
    Task<ScanResultDto> ScanChangesAsync(ScanResultDto previous, IProgress<ScanProgress>? progress = null, CancellationToken cancellationToken = default);

    Task<ScanResultDto> ScanNodeAsync(Guid contentKey, CancellationToken cancellationToken = default);
}
