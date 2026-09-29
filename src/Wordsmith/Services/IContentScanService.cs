using Wordsmith.Models;

namespace Wordsmith.Services;

public interface IContentScanService
{
    Task<ScanResultDto> ScanAsync(CancellationToken cancellationToken = default);

    Task<ScanResultDto> ScanNodeAsync(Guid contentKey, CancellationToken cancellationToken = default);
}
