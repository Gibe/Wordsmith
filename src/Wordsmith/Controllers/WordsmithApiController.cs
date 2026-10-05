using Asp.Versioning;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Umbraco.AI.Core.Profiles;
using Umbraco.Cms.Core.Models.Membership;
using Umbraco.Cms.Core.Security;
using Wordsmith.Models;
using Wordsmith.Options;
using Wordsmith.Persistence;
using Wordsmith.Services;
using Wordsmith.Services.Grammar;
using Wordsmith.Services.Spelling;

namespace Wordsmith.Controllers
{
    [ApiVersion("1.0")]
    [ApiExplorerSettings(GroupName = "Wordsmith")]
    public class WordsmithApiController : WordsmithApiControllerBase
    {
        private readonly IBackOfficeSecurityAccessor _backOfficeSecurityAccessor;
        private readonly IContentScanService _contentScanService;
        private readonly IScanReportStore _scanReportStore;
        private readonly IScanReportExporter _scanReportExporter;
        private readonly ISpellCheckService _spellCheckService;
        private readonly IGrammarCheckClient _grammarCheckClient;
        private readonly IAIProfileService _profileService;
        private readonly GrammarOptions _grammarOptions;

        public WordsmithApiController(
            IBackOfficeSecurityAccessor backOfficeSecurityAccessor,
            IContentScanService contentScanService,
            IScanReportStore scanReportStore,
            IScanReportExporter scanReportExporter,
            ISpellCheckService spellCheckService,
            IGrammarCheckClient grammarCheckClient,
            IAIProfileService profileService,
            IOptions<GrammarOptions> grammarOptions)
        {
            _backOfficeSecurityAccessor = backOfficeSecurityAccessor;
            _contentScanService = contentScanService;
            _scanReportStore = scanReportStore;
            _scanReportExporter = scanReportExporter;
            _spellCheckService = spellCheckService;
            _grammarCheckClient = grammarCheckClient;
            _profileService = profileService;
            _grammarOptions = grammarOptions.Value;
        }

        [HttpGet("ping")]
        [ProducesResponseType<string>(StatusCodes.Status200OK)]
        public string Ping() => "Pong";

        [HttpGet("whoAmI")]
        [ProducesResponseType<IUser>(StatusCodes.Status200OK)]
        public IUser? WhoAmI() => _backOfficeSecurityAccessor.BackOfficeSecurity?.CurrentUser;

        /// <summary>
        /// Reports whether grammar/style checking is ready to use - i.e. whether an Umbraco.AI
        /// Profile aliased <see cref="GrammarOptions.ProfileAlias"/> exists. This is a cheap
        /// profile-lookup, not a live AI call, so it's safe to show on every dashboard load.
        /// Provider/model/credentials are entirely Umbraco.AI's concern now; configure them in
        /// Umbraco.AI's own backoffice settings.
        /// </summary>
        [HttpGet("grammar-status")]
        [ProducesResponseType<Models.GrammarStatusDto>(StatusCodes.Status200OK)]
        public async Task<Models.GrammarStatusDto> GrammarStatus(CancellationToken cancellationToken)
        {
            bool configured = await _profileService.GetProfileByAliasAsync(_grammarOptions.ProfileAlias, cancellationToken) is not null;
            return new Models.GrammarStatusDto
            {
                Provider = "Umbraco.AI",
                Configured = configured
            };
        }

        [HttpGet("scan")]
        [ProducesResponseType<ScanResultDto>(StatusCodes.Status200OK)]
        public async Task<ScanResultDto> Scan(CancellationToken cancellationToken)
        {
            ScanResultDto result = await _contentScanService.ScanAsync(cancellationToken);
            ScanReportSummaryDto summary = await _scanReportStore.SaveAsync(result, cancellationToken);
            result.Id = summary.Id;
            result.ScannedUtc = summary.CreatedUtc;
            return result;
        }

        [HttpGet("scan-node/{contentKey:guid}")]
        [ProducesResponseType<ScanResultDto>(StatusCodes.Status200OK)]
        public async Task<ScanResultDto> ScanNode(Guid contentKey, CancellationToken cancellationToken)
            => await _contentScanService.ScanNodeAsync(contentKey, cancellationToken);

        [HttpGet("reports")]
        [ProducesResponseType<IReadOnlyList<ScanReportSummaryDto>>(StatusCodes.Status200OK)]
        public async Task<IReadOnlyList<ScanReportSummaryDto>> Reports(CancellationToken cancellationToken)
            => await _scanReportStore.GetHistoryAsync(cancellationToken);

        [HttpGet("reports/{id:guid}")]
        [ProducesResponseType<ScanResultDto>(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<ScanResultDto>> Report(Guid id, CancellationToken cancellationToken)
        {
            ScanResultDto? report = await _scanReportStore.GetAsync(id, cancellationToken);
            return report is null ? NotFound() : report;
        }

        [HttpGet("reports/{id:guid}/export")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> ExportReport(Guid id, CancellationToken cancellationToken)
        {
            ScanResultDto? report = await _scanReportStore.GetAsync(id, cancellationToken);
            if (report is null)
            {
                return NotFound();
            }

            byte[] file = _scanReportExporter.Export(report);
            string fileName = _scanReportExporter.CreateFileName(report);
            return File(file, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fileName);
        }

        [HttpPost("editor-check")]
        [ProducesResponseType<EditorGrammarCheckResultDto>(StatusCodes.Status200OK)]
        public async Task<EditorGrammarCheckResultDto> EditorCheck(
            EditorGrammarCheckRequestDto request,
            CancellationToken cancellationToken)
        {
            List<string> warnings = [];
            string text = !string.IsNullOrWhiteSpace(request.Text)
                ? request.Text
                : HtmlTextNormalizer.Normalize(request.Html ?? string.Empty);

            List<GrammarIssueDto> issues = [];
            string propertyAlias = request.PropertyAlias ?? string.Empty;
            string culture = request.Culture ?? string.Empty;

            try
            {
                IEnumerable<SpellingIssue> spellingIssues = _spellCheckService.Check(text, culture);
                issues.AddRange(spellingIssues.Select(issue => new GrammarIssueDto
                {
                    PropertyAlias = propertyAlias,
                    Offset = issue.Offset,
                    Length = issue.Length,
                    Message = $"Possible spelling issue: \"{issue.Word}\"",
                    OriginalText = issue.Word,
                    Suggestions = issue.Suggestions,
                    IssueType = "spelling",
                    Source = "Hunspell"
                }));
            }
            catch (Exception exception)
            {
                warnings.Add($"Spell check failed: {exception.Message}");
            }

            try
            {
                string language = string.IsNullOrWhiteSpace(culture) ? "en" : culture;
                IReadOnlyList<GrammarIssueDto> grammarIssues = await _grammarCheckClient.CheckAsync(text, language, cancellationToken);
                issues.AddRange(grammarIssues);
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception exception)
            {
                warnings.Add($"Grammar check failed: {exception.Message}");
            }

            return new EditorGrammarCheckResultDto
            {
                PropertyAlias = propertyAlias,
                Issues = GrammarIssueDeduplicator.Deduplicate(issues),
                Warnings = warnings,
                CheckedTextLength = text.Length
            };
        }
    }
}
