using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Routing;
using Umbraco.Cms.Core.Services;
using Wordsmith.Models;
using Wordsmith.Options;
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
    private readonly IGrammarAvailability _grammarAvailability;
    private readonly IGrammarScanRateLimiter _rateLimiter;
    private readonly IOptions<GrammarOptions> _options;
    private readonly IPublishedUrlProvider _publishedUrlProvider;
    private readonly ILogger<ContentScanService> _logger;

    public ContentScanService(
        IContentService contentService,
        ITextPropertyExtractor textPropertyExtractor,
        ISpellCheckService spellCheckService,
        IIgnoredWordStore ignoredWordStore,
        IGrammarCheckClient grammarCheckClient,
        IGrammarAvailability grammarAvailability,
        IGrammarScanRateLimiter rateLimiter,
        IOptions<GrammarOptions> options,
        IPublishedUrlProvider publishedUrlProvider,
        ILogger<ContentScanService> logger)
    {
        _contentService = contentService;
        _textPropertyExtractor = textPropertyExtractor;
        _spellCheckService = spellCheckService;
        _ignoredWordStore = ignoredWordStore;
        _grammarCheckClient = grammarCheckClient;
        _grammarAvailability = grammarAvailability;
        _rateLimiter = rateLimiter;
        _options = options;
        _publishedUrlProvider = publishedUrlProvider;
        _logger = logger;
    }

    public async Task<ScanResultDto> ScanAsync(IProgress<ScanProgress>? progress = null, CancellationToken cancellationToken = default)
    {
        DateTime startedUtc = DateTime.UtcNow;
        return await ScanNodesAsync(CollectAllNodes(), startedUtc, progress, cancellationToken);
    }

    public async Task<ScanResultDto> ScanChangesAsync(
        ScanResultDto previous,
        IProgress<ScanProgress>? progress = null,
        CancellationToken cancellationToken = default)
    {
        // Reports saved before incomplete pages were recorded can have skipped checks we can't place. A baseline that
        // says it skipped something but not where would carry those pages over unchecked, so check everything.
        if (previous.Warnings.Count > 0 && previous.IncompleteNodeIds.Count == 0)
        {
            return await ScanAsync(progress, cancellationToken);
        }

        // The new report is dated from when this scan began, so a page edited while it runs is picked up by the next one.
        DateTime startedUtc = DateTime.UtcNow;
        List<IContent> all = CollectAllNodes();

        HashSet<Guid> incomplete = previous.IncompleteNodeIds.ToHashSet();
        List<IContent> toCheck = all
            .Where(node => incomplete.Contains(node.Key) || AsUtc(node.UpdateDate) > previous.ScannedUtc)
            .ToList();

        ScanResultDto fresh = await ScanNodesAsync(toCheck, startedUtc, progress, cancellationToken);

        // Pages that haven't changed keep what the last report found, less anything on the ignore list since.
        HashSet<Guid> rechecked = toCheck.Select(node => node.Key).ToHashSet();
        Dictionary<Guid, PageScanResultDto> before = previous.Pages
            .GroupBy(page => page.NodeId)
            .ToDictionary(group => group.Key, group => group.First());

        List<PageScanResultDto> pages = [.. fresh.Pages];
        foreach (IContent node in all.Where(node => !rechecked.Contains(node.Key)))
        {
            if (!before.TryGetValue(node.Key, out PageScanResultDto? page))
            {
                continue;
            }

            IReadOnlyList<GrammarIssueDto> issues = IgnoredWordFilter.RemoveIgnoredSpelling(page.Issues.ToList(), _ignoredWordStore);
            if (issues.Count > 0)
            {
                pages.Add(DescribePage(node, issues));
            }
        }

        return new ScanResultDto
        {
            Pages = OrderPages(pages),
            Warnings = fresh.Warnings,
            NodesScanned = all.Count,
            NodesRechecked = toCheck.Count,
            PropertiesChecked = fresh.PropertiesChecked,
            TotalIssues = pages.Sum(page => page.IssueCount),
            IncompleteNodeIds = fresh.IncompleteNodeIds,
            ScannedUtc = startedUtc
        };
    }

    private List<IContent> CollectAllNodes()
    {
        List<IContent> nodes = [];
        foreach (IContent root in _contentService.GetRootContent())
        {
            nodes.AddRange(Traverse(root));
        }

        return nodes;
    }

    /// <summary>Umbraco stores update dates in UTC; treat one with no stated kind that way too.</summary>
    private static DateTime AsUtc(DateTime value) => value.Kind == DateTimeKind.Local
        ? value.ToUniversalTime()
        : DateTime.SpecifyKind(value, DateTimeKind.Utc);

    private static PageScanResultDto[] OrderPages(IEnumerable<PageScanResultDto> pages) => pages
        .OrderByDescending(page => page.IssueCount)
        .ThenBy(page => page.Name, StringComparer.OrdinalIgnoreCase)
        .ToArray();

    private PageScanResultDto DescribePage(IContent node, IReadOnlyList<GrammarIssueDto> issues) => new()
    {
        NodeId = node.Key,
        Name = node.Name ?? $"Node {node.Id}",
        ContentTypeAlias = node.ContentType.Alias,
        Url = TryGetUrl(node),
        EditPath = string.Format(Constants.BackofficeEditPathFormat, node.Key),
        Issues = issues
    };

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

        return await ScanNodesAsync([node], DateTime.UtcNow, progress: null, cancellationToken);
    }

    private async Task<ScanResultDto> ScanNodesAsync(
        IEnumerable<IContent> nodes,
        DateTime startedUtc,
        IProgress<ScanProgress>? progress,
        CancellationToken cancellationToken)
    {
        // 1. Collect every text field to check. Spelling is in-process and instant, so it runs here.
        List<NodeScan> nodeScans = [];
        foreach (IContent node in nodes)
        {
            cancellationToken.ThrowIfCancellationRequested();

            NodeScan nodeScan = new(node);
            foreach (IProperty property in node.Properties)
            {
                foreach (ExtractedTextProperty extracted in _textPropertyExtractor.ExtractAll(property))
                {
                    cancellationToken.ThrowIfCancellationRequested();

                    FieldScan field = new(node, extracted, TrimToMaxLength(extracted.PlainText));
                    RunSpellCheck(field);
                    nodeScan.Fields.Add(field);
                }
            }

            nodeScans.Add(nodeScan);
        }

        // 2. Grammar is one slow AI call per field, so run several at once rather than one after another.
        //    Each call still waits its turn at the rate limiter, which spaces out how fast calls start.
        List<FieldScan> fields = nodeScans.SelectMany(nodeScan => nodeScan.Fields).ToList();
        bool grammarConfigured;
        try
        {
            grammarConfigured = await _grammarAvailability.IsConfiguredAsync(cancellationToken);
        }
        catch (Exception exception)
        {
            cancellationToken.ThrowIfCancellationRequested();

            // Not knowing is no reason to lose the spelling results. Try grammar anyway, so a real problem
            // surfaces as a warning on each field and marks its page for another look.
            _logger.LogWarning(exception, "Could not determine whether grammar checking is set up. Attempting the grammar checks anyway.");
            grammarConfigured = true;
        }
        List<FieldScan> grammarFields = grammarConfigured ? fields : [];
        progress?.Report(new ScanProgress(0, grammarFields.Count));

        GrammarOptions options = _options.Value;
        int completed = 0;
        await Parallel.ForEachAsync(
            grammarFields,
            new ParallelOptions
            {
                MaxDegreeOfParallelism = Math.Max(1, options.ScanMaxConcurrency),
                CancellationToken = cancellationToken
            },
            async (field, token) =>
            {
                await RunGrammarCheckAsync(field, options, token);
                progress?.Report(new ScanProgress(Interlocked.Increment(ref completed), grammarFields.Count));
            });

        // 3. Put the results back together in content order, whatever order the checks finished in.
        List<string> warnings = [];
        List<PageScanResultDto> pages = [];
        int totalIssues = 0;

        foreach (NodeScan nodeScan in nodeScans)
        {
            warnings.AddRange(nodeScan.Fields.SelectMany(field => field.Warnings));

            List<GrammarIssueDto> pageIssues = nodeScan.Fields
                .SelectMany(field => field.SpellingIssues.Concat(field.GrammarIssues))
                .ToList();
            if (pageIssues.Count == 0)
            {
                continue;
            }

            List<GrammarIssueDto> deduplicatedIssues = GrammarIssueDeduplicator.Deduplicate(pageIssues);
            totalIssues += deduplicatedIssues.Count;
            pages.Add(DescribePage(nodeScan.Node, deduplicatedIssues));
        }

        return new ScanResultDto
        {
            Pages = OrderPages(pages),
            Warnings = warnings.Distinct(StringComparer.Ordinal).ToArray(),
            NodesScanned = nodeScans.Count,
            PropertiesChecked = fields.Count,
            TotalIssues = totalIssues,
            IncompleteNodeIds = nodeScans
                .Where(nodeScan => nodeScan.Fields.Any(field => field.Warnings.Count > 0))
                .Select(nodeScan => nodeScan.Node.Key)
                .ToArray(),
            ScannedUtc = startedUtc
        };
    }

    /// <summary>Spelling: always runs, synchronous, never blocks a scan on its own.</summary>
    private void RunSpellCheck(FieldScan field)
    {
        try
        {
            field.SpellingIssues.AddRange(
                _spellCheckService
                    .Check(field.Text, null)
                    .Select(issue => MapSpellingIssue(issue, field.Extracted.PropertyPath)
                        .WithOccurrenceIndex(IssueLocation.OccurrenceIndexOf(field.Text, issue.Word, issue.Offset))));
        }
        catch (Exception exception)
        {
            _logger.LogWarning(
                exception,
                "Spell check failed for {PropertyPath} on node {NodeId}.",
                field.Extracted.PropertyPath,
                field.Node.Id);
            field.Warnings.Add($"Skipped spell check for {field.Label}: {exception.Message}");
        }
    }

    /// <summary>
    /// Grammar: degrades gracefully (a warning, and the field keeps its spelling result) if Umbraco.AI
    /// has no Connection/Profile configured, the provider errors, or it doesn't answer in time. Only
    /// the caller cancelling the whole scan is allowed to stop it.
    /// </summary>
    private async Task RunGrammarCheckAsync(FieldScan field, GrammarOptions options, CancellationToken cancellationToken)
    {
        for (int attempt = 0; ; attempt++)
        {
            // Throttle call starts so a scan with many fields doesn't exceed whatever rate limit the admin's
            // configured Connection is subject to. Waiting here doesn't count against the call's timeout.
            await _rateLimiter.WaitAsync(cancellationToken);

            using CancellationTokenSource timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            if (options.ScanRequestTimeoutSeconds > 0)
            {
                timeout.CancelAfter(TimeSpan.FromSeconds(options.ScanRequestTimeoutSeconds));
            }

            try
            {
                IReadOnlyList<GrammarIssueDto> grammarIssues =
                    await _grammarCheckClient.CheckAsync(field.Text, "en", timeout.Token);

                // The provider doesn't know which field it was given, so record it - otherwise the report
                // and its export have a blank Field for every grammar issue.
                field.GrammarIssues.AddRange(
                    IgnoredWordFilter
                        .RemoveIgnoredSpelling(grammarIssues, _ignoredWordStore)
                        .Select(issue => (string.IsNullOrEmpty(issue.PropertyAlias)
                                ? issue.WithPropertyAlias(field.Extracted.PropertyPath)
                                : issue)
                            .WithOccurrenceIndex(IssueLocation.OccurrenceIndexOf(field.Text, issue.OriginalText, issue.Offset))));
                return;
            }
            catch (Exception exception)
            {
                // The scan itself was cancelled (e.g. the browser went away): stop, don't warn.
                cancellationToken.ThrowIfCancellationRequested();

                // A provider's HTTP client may wrap our timeout in its own exception type, so judge by the
                // timeout token rather than by the exception.
                bool timedOut = timeout.IsCancellationRequested;

                if (!timedOut && exception is GrammarProviderException { IsTransient: true } && attempt < options.ScanRetryAttempts)
                {
                    TimeSpan delay = TimeSpan.FromSeconds(Math.Max(0, options.ScanRetryDelaySeconds) * Math.Pow(2, attempt));
                    _logger.LogInformation(
                        "Grammar check hit a temporary error for {PropertyPath} on node {NodeId}; trying again in {Delay}.",
                        field.Extracted.PropertyPath,
                        field.Node.Id,
                        delay);
                    await Task.Delay(delay, cancellationToken);
                    continue;
                }

                _logger.LogWarning(
                    exception,
                    timedOut
                        ? "Grammar check timed out for {PropertyPath} on node {NodeId}."
                        : "Grammar check failed for {PropertyPath} on node {NodeId}.",
                    field.Extracted.PropertyPath,
                    field.Node.Id);

                field.Warnings.Add(timedOut
                    ? $"Skipped grammar check for {field.Label}: no response from the AI provider within {options.ScanRequestTimeoutSeconds} seconds. If your provider is slow, raise Wordsmith:Grammar:ScanRequestTimeoutSeconds."
                    : $"Skipped grammar check for {field.Label}: {exception.Message}");
                return;
            }
        }
    }

    private sealed class NodeScan(IContent node)
    {
        public IContent Node { get; } = node;

        public List<FieldScan> Fields { get; } = [];
    }

    /// <summary>One text field being scanned, and what each check found for it.</summary>
    private sealed class FieldScan(IContent node, ExtractedTextProperty extracted, string text)
    {
        public IContent Node { get; } = node;

        public ExtractedTextProperty Extracted { get; } = extracted;

        public string Text { get; } = text;

        public string Label => $"{Node.Name} ({Node.Id})/{Extracted.PropertyPath}";

        public List<GrammarIssueDto> SpellingIssues { get; } = [];

        public List<GrammarIssueDto> GrammarIssues { get; } = [];

        public List<string> Warnings { get; } = [];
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
