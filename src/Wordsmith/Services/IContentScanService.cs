using Wordsmith.Models;

namespace Wordsmith.Services;

public interface IContentScanService
{
    /// <param name="progress">Optional sink told how many text fields have been checked so far.</param>
    Task<ScanResultDto> ScanAsync(IProgress<ScanProgress>? progress = null, CancellationToken cancellationToken = default);

    Task<ScanResultDto> ScanNodeAsync(Guid contentKey, CancellationToken cancellationToken = default);
}
