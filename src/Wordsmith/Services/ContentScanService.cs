using Microsoft.Extensions.Logging;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Routing;
using Umbraco.Cms.Core.Services;
using Wordsmith.Models;
using Wordsmith.Services.Grammar;
using Wordsmith.Services.Spelling;

namespace Wordsmith.Services;

/// <summary>
/// Scans content nodes for text (including text nested inside Block List/Grid items) and
/// checks it for both spelling issues (<see cref="ISpellCheckService"/>, always run) and
/// grammar/style issues (<see cref="IGrammarCheckClient"/>, backed by Umbraco.AI; fails
/// gracefully to spelling-only when no Connection/Profile is configured).
/// Both sets of issues are merged into each page's issue list as <see cref="GrammarIssueDto"/>
/// entries, tagged via <see cref="GrammarIssueDto.Source"/> ("Hunspell" or the LLM provider's name) so callers
/// and exports can tell them apart.
/// </summary>
public class ContentScanService : IContentScanService
{
    private const int MaxTextLength = 10_000;

    private readonly IContentService _contentService;
    private readonly ITextPropertyExtractor _textPropertyExtractor;
    private readonly ISpellCheckService _spellCheckService;
    private readonly IIgnoredWordStore _ignoredWordStore;
    private readonly IGrammarCheckClient _grammarCheckClient;
    private readonly IGrammarScanRateLimiter _rateLimiter;
    private readonly IPublishedUrlProvider _publishedUrlProvider;
    private readonly ILogger<ContentScanService> _logger;

    public ContentScanService(
        IContentService contentService,
        ITextPropertyExtractor textPropertyExtractor,
        ISpellCheckService spellCheckService,
        IIgnoredWordStore ignoredWordStore,
        IGrammarCheckClient grammarCheckClient,
        IGrammarScanRateLimiter rateLimiter,
        IPublishedUrlProvider publishedUrlProvider,
        ILogger<ContentScanService> logger)
    {
        _contentService = contentService;
        _textPropertyExtractor = textPropertyExtractor;
        _spellCheckService = spellCheckService;
        _ignoredWordStore = ignoredWordStore;
        _grammarCheckClient = grammarCheckClient;
        _rateLimiter = rateLimiter;
        _publishedUrlProvider = publishedUrlProvider;
        _logger = logger;
    }

    public async Task<ScanResultDto> ScanAsync(CancellationToken cancellationToken = default)
    {
        List<IContent> nodes = [];
        foreach (IContent root in _contentService.GetRootContent())
        {
            nodes.AddRange(Traverse(root));
        }

        return await ScanNodesAsync(nodes, cancellationToken);
    }

    public async Task<ScanResultDto> ScanNodeAsync(Guid contentKey, CancellationToken cancellationToken = default)
    {
        IContent? node = _contentService.GetById(contentKey);
        if (node is null)
        {
            return new ScanResultDto
            {
                Pages = [],
                Warnings = [$"No content node was found for key {contentKey}."],
                NodesScanned = 0,
                PropertiesChecked = 0,
                TotalIssues = 0
            };
        }

        return await ScanNodesAsync([node], cancellationToken);
    }

    private async Task<ScanResultDto> ScanNodesAsync(IEnumerable<IContent> nodes, CancellationToken cancellationToken)
    {
        List<string> warnings = [];
        List<PageScanResultDto> pages = [];
        int totalNodesScanned = 0;
        int totalPropertiesChecked = 0;
        int totalIssues = 0;

        foreach (IContent node in nodes)
        {
            cancellationToken.ThrowIfCancellationRequested();
            totalNodesScanned++;

            List<GrammarIssueDto> pageIssues = [];
            foreach (IProperty property in node.Properties)
            {
                foreach (ExtractedTextProperty extracted in _textPropertyExtractor.ExtractAll(property))
                {
                    cancellationToken.ThrowIfCancellationRequested();
                    totalPropertiesChecked++;
                    string textToCheck = TrimToMaxLength(extracted.PlainText);

                    // Spelling: always run, synchronous, never blocks a scan on its own.
                    try
                    {
                        IEnumerable<SpellingIssue> spellingIssues = _spellCheckService.Check(textToCheck, null);
                        pageIssues.AddRange(spellingIssues.Select(issue => MapSpellingIssue(issue, extracted.PropertyPath)));
                    }
                    catch (Exception exception)
                    {
                        _logger.LogWarning(
                            exception,
                            "Spell check failed for {PropertyPath} on node {NodeId}.",
                            extracted.PropertyPath,
                            node.Id);
                        warnings.Add($"Skipped spell check for {node.Name} ({node.Id})/{extracted.PropertyPath}: {exception.Message}");
                    }

                    // Grammar: degrades gracefully (warning, spelling-only) if Umbraco.AI has no
                    // Connection/Profile configured for the checked alias.
                    try
                    {
                        // Throttle calls so a scan with many properties doesn't exceed whatever
                        // rate limit the admin's configured Connection is subject to.
                        await _rateLimiter.WaitAsync(cancellationToken);

                        IReadOnlyList<GrammarIssueDto> grammarIssues =
                            await _grammarCheckClient.CheckAsync(textToCheck, "en", cancellationToken);
                        pageIssues.AddRange(IgnoredWordFilter.RemoveIgnoredSpelling(grammarIssues, _ignoredWordStore));
                    }
                    catch (OperationCanceledException)
                    {
                        throw;
                    }
                    catch (Exception exception)
                    {
                        _logger.LogWarning(
                            exception,
                            "Grammar check failed for {PropertyPath} on node {NodeId}.",
                            extracted.PropertyPath,
                            node.Id);
                        warnings.Add($"Skipped grammar check for {node.Name} ({node.Id})/{extracted.PropertyPath}: {exception.Message}");
                    }
                }
            }

            if (pageIssues.Count == 0)
            {
                continue;
            }

            List<GrammarIssueDto> deduplicatedIssues = GrammarIssueDeduplicator.Deduplicate(pageIssues);
            totalIssues += deduplicatedIssues.Count;
            pages.Add(new PageScanResultDto
            {
                NodeId = node.Key,
                Name = node.Name ?? $"Node {node.Id}",
                ContentTypeAlias = node.ContentType.Alias,
                Url = TryGetUrl(node),
                EditPath = string.Format(Constants.BackofficeEditPathFormat, node.Key),
                Issues = deduplicatedIssues
            });
        }

        return new ScanResultDto
        {
            Pages = pages
                .OrderByDescending(page => page.IssueCount)
                .ThenBy(page => page.Name, StringComparer.OrdinalIgnoreCase)
                .ToArray(),
            Warnings = warnings.Distinct(StringComparer.Ordinal).ToArray(),
            NodesScanned = totalNodesScanned,
            PropertiesChecked = totalPropertiesChecked,
            TotalIssues = totalIssues,
            ScannedUtc = DateTime.UtcNow
        };
    }

    /// <summary>
    /// Maps a spelling-service issue onto the shared <see cref="GrammarIssueDto"/> shape used
    /// by <see cref="PageScanResultDto.Issues"/>. <c>IssueType</c> is the issue category
    /// ("spelling"/"grammar"/"style"/...); <c>Source</c> names the engine that found it
    /// ("Hunspell" here, or the configured LLM provider's name for grammar-provider issues) -
    /// keeping these distinct so the UI doesn't show the same label twice for spelling issues.
    /// </summary>
    private static GrammarIssueDto MapSpellingIssue(SpellingIssue issue, string propertyPath) => new()
    {
        PropertyAlias = propertyPath,
        Offset = issue.Offset,
        Length = issue.Length,
        Message = $"Possible spelling issue: \"{issue.Word}\"",
        OriginalText = issue.Word,
        Suggestions = issue.Suggestions,
        IssueType = "spelling",
        Source = "Hunspell"
    };

    private IEnumerable<IContent> Traverse(IContent root)
    {
        yield return root;

        const int pageSize = 128;
        long pageIndex = 0;

        while (true)
        {
            IEnumerable<IContent> children = _contentService.GetPagedChildren(root.Id, pageIndex, pageSize, out long totalRecords);
            IContent[] childArray = children.ToArray();
            if (childArray.Length == 0)
            {
                yield break;
            }

            foreach (IContent child in childArray)
            {
                yield return child;

                foreach (IContent descendant in Traverse(child))
                {
                    if (descendant.Id != child.Id)
                    {
                        yield return descendant;
                    }
                }
            }

            pageIndex++;
            if (pageIndex * pageSize >= totalRecords)
            {
                yield break;
            }
        }
    }

    /// <summary>
    /// Best-effort front-end URL for a scanned node, for linking out from the dashboard/report.
    /// Returns null for unpublished content, or if URL resolution fails for any reason (e.g. no
    /// front-end route configured) - this is a convenience link, not something a scan should
    /// fail over.
    /// </summary>
    private string? TryGetUrl(IContent node)
    {
        try
        {
            string url = _publishedUrlProvider.GetUrl(node.Key);
            return string.IsNullOrEmpty(url) || url == "#" ? null : url;
        }
        catch (Exception exception)
        {
            _logger.LogDebug(exception, "Could not resolve a front-end URL for node {NodeId}.", node.Id);
            return null;
        }
    }

    private static string TrimToMaxLength(string text)
    {
        if (text.Length <= MaxTextLength)
        {
            return text;
        }

        return text[..MaxTextLength];
    }
}
