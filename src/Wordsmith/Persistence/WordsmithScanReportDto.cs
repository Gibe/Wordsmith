using NPoco;
using Umbraco.Cms.Infrastructure.Persistence.DatabaseAnnotations;

namespace Wordsmith.Persistence;

/// <summary>
/// NPoco row shape for the WordsmithScanReport table: one row per persisted scan report.
/// The full report (pages/issues) is stored as JSON in <see cref="PayloadJson"/>; the other
/// columns are denormalized summary counts so history listings don't need to deserialize it.
/// </summary>
[TableName(TableName)]
[PrimaryKey(nameof(Id), AutoIncrement = false)]
[ExplicitColumns]
public sealed class WordsmithScanReportDto
{
    public const string TableName = "WordsmithScanReport";

    [Column(nameof(Id))]
    [PrimaryKeyColumn(AutoIncrement = false)]
    public Guid Id { get; set; }

    [Column(nameof(CreatedUtc))]
    public DateTime CreatedUtc { get; set; }

    [Column(nameof(NodesScanned))]
    public int NodesScanned { get; set; }

    [Column(nameof(PropertiesChecked))]
    public int PropertiesChecked { get; set; }

    [Column(nameof(TotalIssues))]
    public int TotalIssues { get; set; }

    [Column(nameof(PageCount))]
    public int PageCount { get; set; }

    [Column(nameof(WarningCount))]
    public int WarningCount { get; set; }

    [Column(nameof(PayloadJson))]
    [SpecialDbType(SpecialDbTypes.NVARCHARMAX)]
    [Length(int.MaxValue)]
    [NullSetting(NullSetting = NullSettings.NotNull)]
    public string PayloadJson { get; set; } = string.Empty;
}
