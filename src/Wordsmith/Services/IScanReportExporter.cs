using Wordsmith.Models;

namespace Wordsmith.Services;

public interface IScanReportExporter
{
    byte[] Export(ScanResultDto report);

    string CreateFileName(ScanResultDto report);
}
