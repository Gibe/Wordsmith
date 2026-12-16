using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Umbraco.AI.Core.Profiles;
using Umbraco.Cms.Core.Models.Membership;
using Umbraco.Cms.Core.Security;
using Umbraco.Cms.Web.Common.Authorization;
using Umbraco.Extensions;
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
        private readonly IIgnoredWordStore _ignoredWordStore;
        private readonly IScanProgressTracker _scanProgressTracker;
        private readonly IGrammarCheckClient _grammarCheckClient;
        private readonly IAIProfileService _profileService;
        private readonly GrammarOptions _grammarOptions;

        public WordsmithApiController(
            IBackOfficeSecurityAccessor backOfficeSecurityAccessor,
            IContentScanService contentScanService,
            IScanReportStore scanReportStore,
            IScanReportExporter scanReportExporter,
            ISpellCheckService spellCheckService,
            IIgnoredWordStore ignoredWordStore,
            IScanProgressTracker scanProgressTracker,
            IGrammarCheckClient grammarCheckClient,
            IAIProfileService profileService,
            IOptions<GrammarOptions> grammarOptions)
        {
            _backOfficeSecurityAccessor = backOfficeSecurityAccessor;
            _contentScanService = contentScanService;
            _scanReportStore = scanReportStore;
            _scanReportExporter = scanReportExporter;
            _spellCheckService = spellCheckService;
            _ignoredWordStore = ignoredWordStore;
            _scanProgressTracker = scanProgressTracker;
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

        /// <summary>
        /// The site-wide list of words the spell checker ignores. Anyone with content access can
        /// read it; only administrators can change it (see <see cref="IgnoredWordsDto.CanManage"/>).
        /// </summary>
        [HttpGet("ignored-words")]
        [ProducesResponseType<IgnoredWordsDto>(StatusCodes.Status200OK)]
        public IgnoredWordsDto IgnoredWords() => CreateIgnoredWordsDto();

        [HttpPost("ignored-words")]
        [Authorize(Policy = AuthorizationPolicies.RequireAdminAccess)]
        [ProducesResponseType<IgnoredWordsDto>(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public ActionResult<IgnoredWordsDto> AddIgnoredWord(IgnoreWordRequestDto request)
        {
            if (string.IsNullOrWhiteSpace(request.Word))
            {
                return BadRequest("A word is required.");
            }

            _ignoredWordStore.Add(request.Word);
            return CreateIgnoredWordsDto();
        }

        [HttpDelete("ignored-words")]
        [Authorize(Policy = AuthorizationPolicies.RequireAdminAccess)]
        [ProducesResponseType<IgnoredWordsDto>(StatusCodes.Status200OK)]
        public IgnoredWordsDto RemoveIgnoredWord([FromQuery] string word)
        {
            _ignoredWordStore.Remove(word);
            return CreateIgnoredWordsDto();
        }

        private IgnoredWordsDto CreateIgnoredWordsDto() => new()
        {
            Words = _ignoredWordStore.GetAll(),
            CanManage = _backOfficeSecurityAccessor.BackOfficeSecurity?.CurrentUser?.IsAdmin() == true
        };

        /// <summary>
        /// Scans the whole site and saves the report. Pass a <paramref name="scanId"/> (any new GUID) and poll
        /// <c>scan-progress/{scanId}</c> from the browser to follow how far the scan has got. With
        /// <paramref name="changesOnly"/>, only pages edited since the latest saved report are checked again
        /// (a full scan is done if there is no earlier report to build on).
        /// </summary>
        [HttpGet("scan")]
        [ProducesResponseType<ScanResultDto>(StatusCodes.Status200OK)]
        public async Task<ScanResultDto> Scan([FromQuery] Guid? scanId, [FromQuery] bool changesOnly, CancellationToken cancellationToken)
        {
            IProgress<ScanProgress>? progress = scanId is { } id ? _scanProgressTracker.Begin(id) : null;

            try
            {
                ScanResultDto? previous = null;
                if (changesOnly)
                {
                    IReadOnlyList<ScanReportSummaryDto> history = await _scanReportStore.GetHistoryAsync(cancellationToken);
                    if (history.Count > 0)
                    {
                        previous = await _scanReportStore.GetAsync(history[0].Id, cancellationToken);
                    }
                }

                ScanResultDto result = previous is null
                    ? await _contentScanService.ScanAsync(progress, cancellationToken)
                    : await _contentScanService.ScanChangesAsync(previous, progress, cancellationToken);
                ScanReportSummaryDto summary = await _scanReportStore.SaveAsync(result, cancellationToken);
                result.Id = summary.Id;
                result.ScannedUtc = summary.CreatedUtc;
                return result;
            }
            finally
            {
                if (scanId is { } finishedId)
                {
                    _scanProgressTracker.Complete(finishedId);
                }
            }
        }

        [HttpGet("scan-progress/{scanId:guid}")]
        [ProducesResponseType<ScanProgressDto>(StatusCodes.Status200OK)]
        public ScanProgressDto ScanProgress(Guid scanId) => _scanProgressTracker.Get(scanId);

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
                issues.AddRange(
                    IgnoredWordFilter
                        .RemoveIgnoredSpelling(grammarIssues, _ignoredWordStore)
                        .Select(issue => string.IsNullOrEmpty(issue.PropertyAlias) ? issue.WithPropertyAlias(propertyAlias) : issue));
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
