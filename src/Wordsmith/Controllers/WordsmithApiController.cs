using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Umbraco.Cms.Core.Models.Membership;
using Umbraco.Cms.Core.Security;
using Umbraco.Cms.Web.Common.Authorization;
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
        private readonly IGrammarProviderFactory _grammarProviderFactory;
        private readonly IGrammarProviderSettingsProvider _grammarProviderSettingsProvider;
        private readonly IGrammarProviderSettingsStore _grammarProviderSettingsStore;

        public WordsmithApiController(
            IBackOfficeSecurityAccessor backOfficeSecurityAccessor,
            IContentScanService contentScanService,
            IScanReportStore scanReportStore,
            IScanReportExporter scanReportExporter,
            ISpellCheckService spellCheckService,
            IGrammarProviderFactory grammarProviderFactory,
            IGrammarProviderSettingsProvider grammarProviderSettingsProvider,
            IGrammarProviderSettingsStore grammarProviderSettingsStore)
        {
            _backOfficeSecurityAccessor = backOfficeSecurityAccessor;
            _contentScanService = contentScanService;
            _scanReportStore = scanReportStore;
            _scanReportExporter = scanReportExporter;
            _spellCheckService = spellCheckService;
            _grammarProviderFactory = grammarProviderFactory;
            _grammarProviderSettingsProvider = grammarProviderSettingsProvider;
            _grammarProviderSettingsStore = grammarProviderSettingsStore;
        }

        [HttpGet("ping")]
        [ProducesResponseType<string>(StatusCodes.Status200OK)]
        public string Ping() => "Pong";

        [HttpGet("whoAmI")]
        [ProducesResponseType<IUser>(StatusCodes.Status200OK)]
        public IUser? WhoAmI() => _backOfficeSecurityAccessor.BackOfficeSecurity?.CurrentUser;

        [HttpGet("grammar-status")]
        [ProducesResponseType<Models.GrammarStatusDto>(StatusCodes.Status200OK)]
        public Models.GrammarStatusDto GrammarStatus()
        {
            GrammarProviderOptions effective = _grammarProviderSettingsProvider.GetEffective();
            return new Models.GrammarStatusDto
            {
                Provider = effective.Provider.ToString(),
                Configured = effective.Provider != GrammarProvider.None
            };
        }

        /// <summary>
        /// Grammar provider settings management — restricted to Umbraco admins, since it stores
        /// third-party API keys. Lets a site owner without access to appsettings.json/the
        /// codebase configure grammar checking entirely from the backoffice.
        /// </summary>
        [HttpGet("grammar-settings")]
        [Authorize(Policy = AuthorizationPolicies.RequireAdminAccess)]
        [ProducesResponseType<GrammarSettingsDto>(StatusCodes.Status200OK)]
        public GrammarSettingsDto GrammarSettings()
        {
            GrammarProviderOptions effective = _grammarProviderSettingsProvider.GetEffective();
            return new GrammarSettingsDto
            {
                Provider = effective.Provider.ToString(),
                ApiKeyConfigured = !string.IsNullOrEmpty(effective.ApiKey),
                Model = effective.Model,
                Source = _grammarProviderSettingsProvider.GetSource().ToString()
            };
        }

        [HttpPut("grammar-settings")]
        [Authorize(Policy = AuthorizationPolicies.RequireAdminAccess)]
        [ProducesResponseType<GrammarSettingsDto>(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public ActionResult<GrammarSettingsDto> UpdateGrammarSettings(UpdateGrammarSettingsRequestDto request)
        {
            if (!Enum.TryParse(request.Provider, ignoreCase: true, out GrammarProvider provider))
            {
                return BadRequest($"Unknown provider '{request.Provider}'.");
            }

            if (provider != GrammarProvider.None)
            {
                bool willHaveApiKey = !string.IsNullOrEmpty(request.ApiKey)
                    || (request.ApiKey is null && !string.IsNullOrEmpty(_grammarProviderSettingsProvider.GetEffective().ApiKey));

                if (!willHaveApiKey)
                {
                    return BadRequest($"An API key is required to use provider '{provider}'.");
                }
            }

            _grammarProviderSettingsStore.Save(provider, request.ApiKey, request.Model);

            return GrammarSettings();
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
                IGrammarCheckClient grammarClient = _grammarProviderFactory.GetClient();
                string language = string.IsNullOrWhiteSpace(culture) ? "en" : culture;
                IReadOnlyList<GrammarIssueDto> grammarIssues = await grammarClient.CheckAsync(text, language, cancellationToken);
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
