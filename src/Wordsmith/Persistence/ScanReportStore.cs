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
                // The database hands back an Unspecified-kind DateTime, which is serialized without a
                // trailing Z and so shown by the browser as local time - an hour out during BST.
                CreatedUtc = DateTime.SpecifyKind(row.CreatedUtc, DateTimeKind.Utc),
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

        ScanResultDto? result = JsonSerializer.Deserialize<ScanResultDto>(dto.PayloadJson, SerializerOptions);
        if (result is not null)
        {
            NormaliseLegacySources(result);
        }

        return result;
    }

    /// <summary>
    /// Reports saved before the move to Umbraco.AI recorded the provider's own name ("Gemini",
    /// "OpenAi", ...) as an issue's source. Everything that isn't Hunspell is now reported as
    /// "Umbraco.AI", so relabel old reports on read to match what new scans (and the editor) show.
    /// </summary>
    internal static void NormaliseLegacySources(ScanResultDto result)
    {
        foreach (PageScanResultDto page in result.Pages)
        {
            page.Issues = page.Issues
                .Select(issue => issue.Source is "Hunspell" or "Umbraco.AI"
                    ? issue
                    : new GrammarIssueDto
                    {
                        PropertyAlias = issue.PropertyAlias,
                        IssueType = issue.IssueType,
                        Source = "Umbraco.AI",
                        Message = issue.Message,
                        OriginalText = issue.OriginalText,
                        Suggestions = issue.Suggestions,
                        Offset = issue.Offset,
                        Length = issue.Length
                    })
                .ToList();
        }
    }
}
