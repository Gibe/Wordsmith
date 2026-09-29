using Umbraco.Cms.Core.Packaging;
using Umbraco.Cms.Infrastructure.Migrations;

namespace Wordsmith.Persistence;

// -----------------------------------------------------------------------------------------
// Composer wiring required (not done here — another step wires the Composer):
//
//     builder.WithCollectionBuilder<PackageMigrationPlanCollectionBuilder>().Add<WordsmithMigrationPlan>();
//
// (PackageMigrationPlanCollectionBuilder is in namespace Umbraco.Cms.Core.Packaging). That
// single line, added inside WordsmithApiComposer, is enough: subclassing
// AutomaticPackageMigrationPlan (Umbraco.Cms.Infrastructure.Packaging) means Umbraco runs the
// plan automatically on every startup and tracks which steps have already been applied (per
// package name + step name), so it is idempotent/safe to run every startup.
// Verified directly against the Umbraco.Cms.Infrastructure/Core 17.0.0 assemblies via
// reflection: PackageMigrationPlan (Umbraco.Cms.Core.Packaging) has a virtual DefinePlan()
// we override below; its sibling AutomaticPackageMigrationPlan seals DefinePlan() (it derives
// its plan by convention instead), so we subclass PackageMigrationPlan directly. There is no
// "AddPackageMigrationPlan" builder extension method — registration goes through
// PackageMigrationPlanCollectionBuilder.Add<T>() as shown above.
// -----------------------------------------------------------------------------------------

/// <summary>
/// Package migration plan for Wordsmith. Currently a single step: create the
/// <see cref="WordsmithScanReportDto.TableName"/> table used to persist scan reports.
/// </summary>
public sealed class WordsmithMigrationPlan : PackageMigrationPlan
{
    public WordsmithMigrationPlan()
        : base("Wordsmith")
    {
    }

    protected override void DefinePlan()
    {
        // PageCount/WarningCount were part of the original table shape from the start (this
        // package has never actually shipped, so there's no upgrade path to preserve) — adding
        // them via a later ALTER TABLE step isn't viable anyway, since SQLite (a supported
        // Umbraco database provider) doesn't support ALTER TABLE ADD COLUMN through this
        // migration builder.
        To<AddWordsmithScanReportTableMigration>("wordsmith-scan-report-table-v1");
    }
}

/// <summary>
/// Creates the WordsmithScanReport table if it doesn't already exist.
/// </summary>
public sealed class AddWordsmithScanReportTableMigration : AsyncMigrationBase
{
    public AddWordsmithScanReportTableMigration(IMigrationContext context)
        : base(context)
    {
    }

    protected override Task MigrateAsync()
    {
        if (TableExists(WordsmithScanReportDto.TableName) == false)
        {
            Create.Table<WordsmithScanReportDto>().Do();
        }

        return Task.CompletedTask;
    }
}
