using System.Linq;
using System.Text.Json;
using Umbraco.Cms.Infrastructure.Scoping;
using Wordsmith.Models;

namespace Wordsmith.Persistence;

/// <summary>
/// Stores scan reports in the WordsmithScanReport database table (see
/// <see cref="WordsmithMigrationPlan"/> for the table creation migration).
/// </summary>
public sealed class ScanReportStore : IScanReportStore
{
    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = false
    };

    private readonly IScopeProvider _scopeProvider;

    public ScanReportStore(IScopeProvider scopeProvider)
    {
        _scopeProvider = scopeProvider;
    }

    public async Task<ScanReportSummaryDto> SaveAsync(ScanResultDto result, CancellationToken ct = default)
    {
        Guid id = result.Id ?? Guid.NewGuid();
        DateTime createdUtc = result.ScannedUtc == default ? DateTime.UtcNow : result.ScannedUtc;

        ScanResultDto persisted = new()
        {
            Id = id,
            ScannedUtc = createdUtc,
            Pages = result.Pages,
            Warnings = result.Warnings,
            NodesScanned = result.NodesScanned,
            PropertiesChecked = result.PropertiesChecked,
            TotalIssues = result.TotalIssues
        };

        WordsmithScanReportDto dto = new()
        {
            Id = id,
            CreatedUtc = createdUtc,
            NodesScanned = result.NodesScanned,
            PropertiesChecked = result.PropertiesChecked,
            TotalIssues = result.TotalIssues,
            PageCount = result.Pages.Count,
            WarningCount = result.Warnings.Count,
            PayloadJson = JsonSerializer.Serialize(persisted, SerializerOptions)
        };

        using IScope scope = _scopeProvider.CreateScope();
        await scope.Database.InsertAsync(dto, ct);
        scope.Complete();

        return new ScanReportSummaryDto
        {
            Id = dto.Id,
            CreatedUtc = dto.CreatedUtc,
            NodesScanned = dto.NodesScanned,
            PropertiesChecked = dto.PropertiesChecked,
            TotalIssues = dto.TotalIssues,
            PageCount = dto.PageCount,
            WarningCount = dto.WarningCount
        };
    }

    public async Task<IReadOnlyList<ScanReportSummaryDto>> GetHistoryAsync(CancellationToken ct = default)
    {
        using IScope scope = _scopeProvider.CreateScope(autoComplete: true);

        // Summary columns only (no PayloadJson) so history listings stay fast.
        string sql = $"""
            SELECT [Id], [CreatedUtc], [NodesScanned], [PropertiesChecked], [TotalIssues], [PageCount], [WarningCount]
            FROM [{WordsmithScanReportDto.TableName}]
            ORDER BY [CreatedUtc] DESC
            """;

        List<WordsmithScanReportDto> rows = await scope.Database.FetchAsync<WordsmithScanReportDto>(sql, ct);

        return rows
            .Select(row => new ScanReportSummaryDto
            {
                Id = row.Id,
                CreatedUtc = row.CreatedUtc,
                NodesScanned = row.NodesScanned,
                PropertiesChecked = row.PropertiesChecked,
                TotalIssues = row.TotalIssues,
                PageCount = row.PageCount,
                WarningCount = row.WarningCount
            })
            .ToArray();
    }

    public async Task<ScanResultDto?> GetAsync(Guid id, CancellationToken ct = default)
    {
        using IScope scope = _scopeProvider.CreateScope(autoComplete: true);

        string sql = $"SELECT * FROM [{WordsmithScanReportDto.TableName}] WHERE [Id] = @0";
        List<WordsmithScanReportDto> rows = await scope.Database.FetchAsync<WordsmithScanReportDto>(sql, new object[] { id }, ct);
        WordsmithScanReportDto? dto = rows.SingleOrDefault();
        if (dto is null || string.IsNullOrWhiteSpace(dto.PayloadJson))
        {
            return null;
        }

        return JsonSerializer.Deserialize<ScanResultDto>(dto.PayloadJson, SerializerOptions);
    }
}
