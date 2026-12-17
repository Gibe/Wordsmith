import {
  LitElement,
  css,
  customElement,
  html,
  nothing,
  state,
} from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin } from "@umbraco-cms/backoffice/element-api";
import { umbOpenModal } from "@umbraco-cms/backoffice/modal";
import { UMB_NOTIFICATION_CONTEXT } from "@umbraco-cms/backoffice/notification";
import type {
  ScanProgress,
  ScanReportSummary,
  ScanResult,
} from "../services/grammar-checker.types.js";
import {
  exportReport,
  getGrammarStatus,
  getReport,
  getScanProgress,
  listReports,
  scanSite,
} from "../services/grammar-checker.client.js";
import { addIgnoredWord, getIgnoredWords } from "../services/ignored-words.client.js";
import "../components/fix-bar.element.js";
import "../components/warnings.element.js";
import type { AddFixDetail } from "../components/issues-table.element.js";
import { isFixable, refreshChoices, suggestionsFor, summariseChoices, toFixChoice, type FixChoice } from "../services/fix-basket.js";
import { flattenIssues, pageCount, pageSlice, withOccurrenceIndexes, withoutIssues, type IssueRow } from "../services/issue-rows.js";
import { describeScanProgress, newScanId } from "../services/scan-progress.js";
import { wordsmithSectionPath } from "../services/section-path.js";
import { withoutIgnoredWord } from "../services/scan-result.utils.js";
import "../components/issues-table.element.js";
import { wordsmithStyles } from "../components/wordsmith-styles.js";
import { WORDSMITH_APPLY_FIXES_MODAL } from "./apply-fixes-modal.token.js";

const HISTORY_PAGE_SIZE = 10;

/**
 * The "Scan" tab of the Wordsmith section: run a site scan, read the results as a table, and reopen or
 * export earlier reports. Provider status and the ignore list live on the Settings tab.
 */
@customElement("wordsmith-dashboard")
export class WordsmithDashboardElement extends UmbElementMixin(LitElement) {
  @state()
  private _result?: ScanResult;

  // The result flattened into table rows. Kept in step with `_result` (see #setResult) rather than
  // rebuilt on every render, so a large report isn't re-flattened each time the elapsed time ticks.
  @state()
  private _rows: Array<IssueRow> = [];

  @state()
  private _history: Array<ScanReportSummary> = [];

  @state()
  private _error?: string;

  @state()
  private _historyError?: string;

  @state()
  private _isLoading = false;

  @state()
  private _scanProgress?: ScanProgress;

  @state()
  private _scanElapsedSeconds = 0;

  @state()
  private _isHistoryLoading = false;

  @state()
  private _isExporting = false;

  @state()
  private _canIgnoreWords = false;

  // Unknown until the status arrives, and stays unknown if it can't be fetched, so the note only shows when we're sure.
  @state()
  private _grammarConfigured?: boolean;

  // The fixes the user has added, keyed by results-table row id.
  @state()
  private _fixes: ReadonlyMap<string, FixChoice> = new Map();

  @state()
  private _resultsOpen = true;

  // Starts closed: the history is for picking an older report, and shouldn't make the page longer until it is wanted.
  @state()
  private _historyOpen = false;

  @state()
  private _historyPage = 1;

  override connectedCallback(): void {
    super.connectedCallback();
    void this.#loadHistory(true);

    getGrammarStatus()
      .then((status) => (this._grammarConfigured = status.configured))
      .catch(() => undefined);

    // Non-fatal: without this the "Ignore word" buttons just stay hidden.
    getIgnoredWords()
      .then((ignored) => (this._canIgnoreWords = ignored.canManage))
      .catch(() => undefined);
  }

  #setResult(result?: ScanResult) {
    this._result = result;
    this._rows = flattenIssues(result);

    // A fix for an issue that is no longer in the results (ignored, or applied) has nothing to apply to, and the
    // rest take the issue's current occurrence number.
    this._fixes = refreshChoices(this._rows, this._fixes);
  }

  /** A different report means different issues: the basket belongs to the one it was filled from. */
  #startFromScratch(result?: ScanResult) {
    this._fixes = new Map();
    this.#setResult(result);
  }

  async #loadHistory(selectLatest: boolean) {
    this._isHistoryLoading = true;
    this._historyError = undefined;

    try {
      this._history = await listReports();
      this._historyPage = 1;
      if (selectLatest && this._history.length > 0) {
        this.#startFromScratch(await getReport(this._history[0].reportId));
      }
    } catch (error) {
      this._historyError = error instanceof Error ? error.message : "The report history failed to load.";
    } finally {
      this._isHistoryLoading = false;
    }
  }

  #onClickScan = (event: Event) => this.#runScan(event, false);

  #onClickScanChanges = (event: Event) => this.#runScan(event, true);

  async #runScan(event: Event, changesOnly: boolean) {
    const buttonElement = event.currentTarget as HTMLElement & { state?: string };
    buttonElement.state = "waiting";
    this._isLoading = true;
    this._error = undefined;
    this._scanProgress = undefined;
    this._scanElapsedSeconds = 0;

    // The scan is one long request, so follow it with a second, short request once a second.
    const scanId = newScanId();
    const startedAt = Date.now();
    let polling = false;
    const pollTimer = setInterval(async () => {
      this._scanElapsedSeconds = Math.round((Date.now() - startedAt) / 1000);
      if (polling) {
        return;
      }

      polling = true;
      try {
        this._scanProgress = await getScanProgress(scanId);
      } catch {
        // Progress is a nicety: if a poll fails the scan carries on and the general message stays.
      } finally {
        polling = false;
      }
    }, 1000);

    try {
      this.#startFromScratch(await scanSite(scanId, changesOnly));
      await this.#loadHistory(false);
      buttonElement.state = "success";
    } catch (error) {
      this._error = error instanceof Error ? error.message : "The scan failed.";
      buttonElement.state = "failed";
    } finally {
      clearInterval(pollTimer);
      this._isLoading = false;
    }
  }

  #onClickOpenReport = async (event: Event, reportId: string) => {
    const buttonElement = event.currentTarget as HTMLElement & { state?: string };
    buttonElement.state = "waiting";
    this._error = undefined;

    try {
      this.#startFromScratch(await getReport(reportId));
      buttonElement.state = undefined;

      // The summary and results are at the top of the page and the history is below them, so without
      // this nothing visibly changes when you click View.
      await this.updateComplete;
      this.shadowRoot?.getElementById("site-scan")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      this._error = error instanceof Error ? error.message : "The report could not be opened.";
      buttonElement.state = "failed";
    }
  };

  #onClickExport = async (reportId?: string) => {
    if (!reportId) {
      return;
    }

    this._error = undefined;
    this._isExporting = true;

    try {
      const { blob, fileName } = await exportReport(reportId);
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = fileName;
      anchor.click();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      this._error = error instanceof Error ? error.message : "The report export failed.";
    } finally {
      this._isExporting = false;
    }
  };

  async #onIgnoreWord(word: string) {
    this._error = undefined;

    try {
      await addIgnoredWord(word);
      if (this._result) {
        this.#setResult(withoutIgnoredWord(this._result, word));
      }
    } catch (error) {
      this._error = error instanceof Error ? error.message : "The word could not be ignored.";
    }
  }

  #onAddFix(detail: AddFixDetail) {
    this._fixes = new Map(this._fixes).set(detail.row.id, toFixChoice(detail.row, detail.suggestion));
  }

  #onAddFixes(details: Array<AddFixDetail>) {
    const next = new Map(this._fixes);
    for (const detail of details) {
      next.set(detail.row.id, toFixChoice(detail.row, detail.suggestion));
    }
    this._fixes = next;
  }

  #onRemoveFix(rowId: string) {
    const next = new Map(this._fixes);
    next.delete(rowId);
    this._fixes = next;
  }

  async #notify(color: "positive" | "warning", message: string) {
    const notifications = await this.getContext(UMB_NOTIFICATION_CONTEXT);
    notifications?.peek(color, { data: { message } });
  }

  async #onApplyFixes() {
    const fixes = [...this._fixes.values()];
    if (fixes.length === 0) {
      return;
    }

    // The rest of the fixable issues on those pages: applying fixes changes which occurrence they are.
    const pageIds = new Set(fixes.map((fix) => fix.pageId));
    const others = this._rows
      .filter((row) => pageIds.has(row.pageId) && isFixable(row.issue) && !this._fixes.has(row.id))
      .map((row) => toFixChoice(row, suggestionsFor(row.issue)[0]));

    let outcome;
    try {
      outcome = await umbOpenModal(this, WORDSMITH_APPLY_FIXES_MODAL, { data: { fixes, others } });
    } catch {
      return; // Cancelled: nothing was changed.
    }

    if (!outcome) {
      return;
    }

    // Fixes on pages the user left out of this apply come off the list as well: they chose not to make them.
    for (const id of outcome.excludedIds) {
      this.#onRemoveFix(id);
    }

    // Those issues are fixed now, so take them out of the results, and bring the occurrence numbers of the ones
    // left up to date. (The saved report in the history is a snapshot of the scan and isn't changed, and a new
    // scan gives a fresh one.)
    if (outcome.appliedIds.length > 0 && this._result) {
      const rebased = new Map(outcome.rebased.map((entry) => [entry.id, entry.occurrenceIndex]));
      this.#setResult(withoutIssues(withOccurrenceIndexes(this._result, rebased), new Set(outcome.appliedIds)));
    }

    const fixed = `${outcome.appliedIds.length} fix${outcome.appliedIds.length === 1 ? "" : "es"}`;
    const pages = `${outcome.savedPages} page${outcome.savedPages === 1 ? "" : "s"}`;
    if (outcome.failedPages.length > 0) {
      void this.#notify(
        "warning",
        `Applied ${fixed} to ${pages}, but ${outcome.failedPages.length} page${outcome.failedPages.length === 1 ? "" : "s"} could not be updated.`,
      );
    } else if (outcome.appliedIds.length > 0) {
      void this.#notify(
        "positive",
        `Applied ${fixed} to ${pages}${outcome.publishedPages > 0 ? ` and published ${outcome.publishedPages}` : ""}. Run a new scan to refresh the report.`,
      );
    }
  }

  #isLatestReport(): boolean {
    return Boolean(this._result?.reportId && this._history[0]?.reportId === this._result.reportId);
  }

  #formatDate(value: string): string {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  }

  #renderScanProgress() {
    const { message, percent } = describeScanProgress(this._scanProgress, this._scanElapsedSeconds);

    return html`
      <div class="scan-progress" role="status" aria-live="polite">
        <p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>${message}</span></p>
        ${percent !== undefined ? html`<uui-progress-bar .progress=${percent}></uui-progress-bar>` : nothing}
      </div>
    `;
  }

  #renderSummary() {
    if (!this._result) {
      return html`<p class="status-message">Run a scan to review spelling and grammar issues across your site.</p>`;
    }

    return html`
      <div class="report-meta">
        <span>${this.#isLatestReport() ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt ? html`<span>Scanned ${this.#formatDate(this._result.createdAt)}</span>` : nothing}
        ${typeof this._result.nodesRechecked === "number"
          ? html`<span>Rechecked ${this._result.nodesRechecked} of ${this._result.totalNodesScanned} pages (those edited since the report before it); the rest are carried over.</span>`
          : nothing}
      </div>
      <div class="summary-grid">
        <div class="summary-card">
          <span class="summary-label">Pages with issues</span>
          <strong>${this._result.pages.length}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Issues found</span>
          <strong>${this._result.totalIssues}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Nodes scanned</span>
          <strong>${this._result.totalNodesScanned}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Fields checked</span>
          <strong>${this._result.totalPropertiesChecked}</strong>
        </div>
      </div>
    `;
  }

  #renderWarnings() {
    if (!this._result?.warnings.length) {
      return nothing;
    }

    return html`<wordsmith-warnings .warnings=${this._result.warnings}></wordsmith-warnings>`;
  }

  /** A click anywhere in a box's header (its title, the count beside it, the chevron) opens or closes the box. */
  #onHeaderClick(event: Event, toggle: () => void) {
    const box = event.currentTarget as HTMLElement;
    const inHeader = event.composedPath().some((node) => node instanceof HTMLElement && node.id === "header" && node.getRootNode() === box.shadowRoot);
    if (inHeader) {
      toggle();
    }
  }

  // The chevron shows the state and is the way in for the keyboard. The click itself is handled by the header.
  #renderToggle(open: boolean, what: string) {
    return html`<uui-button
      slot="header-actions"
      compact
      look="default"
      label=${`${open ? "Collapse" : "Expand"} ${what}`}
      aria-expanded=${open ? "true" : "false"}
    ><uui-icon name=${open ? "icon-navigation-up" : "icon-navigation-down"}></uui-icon></uui-button>`;
  }

  #renderResults() {
    const resultPages = this._result?.pages.length ?? 0;

    return html`
      <uui-box id="results" headline="Results" class="flush collapsible" @click=${(event: Event) => this.#onHeaderClick(event, () => (this._resultsOpen = !this._resultsOpen))}>
        ${this._result
          ? html`<div slot="header">${this._rows.length} issue${this._rows.length === 1 ? "" : "s"} across ${resultPages} page${resultPages === 1 ? "" : "s"}</div>`
          : nothing}
        ${this.#renderToggle(this._resultsOpen, "results")}
        ${!this._resultsOpen
          ? nothing
          : !this._result
          ? html`<p class="note">Run a scan, or open a saved report below, to see the issues found.</p>`
          : this._rows.length === 0
            ? html`<p class="note">No spelling or grammar issues found in this report.</p>`
            : html`<wordsmith-issues-table
                show-page
                show-fixes
                ?can-ignore=${this._canIgnoreWords}
                .rows=${this._rows}
                .fixes=${new Map([...this._fixes].map(([id, choice]) => [id, choice.suggestion]))}
                @ignore-word=${(event: CustomEvent<string>) => this.#onIgnoreWord(event.detail)}
                @add-fix=${(event: CustomEvent<AddFixDetail>) => this.#onAddFix(event.detail)}
                @add-fixes=${(event: CustomEvent<Array<AddFixDetail>>) => this.#onAddFixes(event.detail)}
                @remove-fix=${(event: CustomEvent<string>) => this.#onRemoveFix(event.detail)}
              ></wordsmith-issues-table>`}
      </uui-box>
    `;
  }

  #renderHistory() {
    const pages = pageCount(this._history.length, HISTORY_PAGE_SIZE);
    const current = Math.min(this._historyPage, pages);
    const first = (current - 1) * HISTORY_PAGE_SIZE + 1;
    const last = Math.min(current * HISTORY_PAGE_SIZE, this._history.length);

    return html`
      <uui-box id="history" headline="Report history" class="flush collapsible" @click=${(event: Event) => this.#onHeaderClick(event, () => (this._historyOpen = !this._historyOpen))}>
        ${this._history.length > 0
          ? html`<div slot="header">${this._history.length} saved report${this._history.length === 1 ? "" : "s"}</div>`
          : nothing}
        ${this.#renderToggle(this._historyOpen, "report history")}
        ${this._historyOpen ? this.#renderHistoryBody(current, pages, first, last) : nothing}
      </uui-box>
    `;
  }

  #renderHistoryBody(current: number, pages: number, first: number, last: number) {
    return html`
      ${this._isHistoryLoading
        ? html`<p class="note status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>`
        : nothing}
      ${this._historyError ? html`<p class="note error-message">${this._historyError}</p>` : nothing}
      ${this._history.length === 0 && !this._isHistoryLoading
        ? html`<p class="note">No saved reports yet. Run your first site scan to create one.</p>`
        : html`
            <uui-table aria-label="Saved scan reports">
              <uui-table-head>
                <uui-table-head-cell>Scanned</uui-table-head-cell>
                <uui-table-head-cell>Issues</uui-table-head-cell>
                <uui-table-head-cell>Pages</uui-table-head-cell>
                <uui-table-head-cell></uui-table-head-cell>
              </uui-table-head>
              ${pageSlice(this._history, current, HISTORY_PAGE_SIZE).map(
                (report) => html`
                  <uui-table-row class=${this._result?.reportId === report.reportId ? "active" : ""}>
                    <uui-table-cell>
                      <strong>${this.#formatDate(report.createdAt)}</strong>
                      ${this._result?.reportId === report.reportId ? html`<uui-tag look="secondary" compact>Viewing</uui-tag>` : nothing}
                    </uui-table-cell>
                    <uui-table-cell>${report.totalIssues}</uui-table-cell>
                    <uui-table-cell>${report.pageCount}</uui-table-cell>
                    <uui-table-cell>
                      <div class="actions">
                        <uui-button compact label="View report" look="secondary" @click=${(event: Event) => this.#onClickOpenReport(event, report.reportId)}>View</uui-button>
                        <uui-button compact label="Export report" look="outline" @click=${() => this.#onClickExport(report.reportId)}>Export</uui-button>
                      </div>
                    </uui-table-cell>
                  </uui-table-row>
                `,
              )}
            </uui-table>
            ${pages > 1
              ? html`
                  <div class="pagination">
                    <span>Showing ${first}-${last} of ${this._history.length} reports</span>
                    <uui-pagination .total=${pages} .current=${current} @change=${(event: Event) => (this._historyPage = (event.target as HTMLElement & { current: number }).current)}></uui-pagination>
                  </div>
                `
              : nothing}
          `}
    `;
  }

  #renderFixBar() {
    if (this._fixes.size === 0) {
      return nothing;
    }

    const { fixes, pages } = summariseChoices([...this._fixes.values()]);

    return html`
      <wordsmith-fix-bar
        .count=${fixes}
        .total=${this._rows.filter((row) => isFixable(row.issue)).length}
        .pages=${pages}
        @clear=${() => (this._fixes = new Map())}
        @apply=${() => this.#onApplyFixes()}
      ></wordsmith-fix-bar>
    `;
  }

  override render() {
    return html`
      <uui-box id="site-scan" headline="Site Content Scan">
        <div slot="header">Spelling (Hunspell) and grammar/style (Umbraco.AI) review, with saved reporting</div>
        <div class="actions">
          <uui-button
            label="Scan site"
            color="default"
            look="primary"
            state=${this._isLoading ? "waiting" : undefined}
            ?disabled=${this._isLoading}
            @click=${this.#onClickScan}
          >Scan Site</uui-button>
          <uui-button
            label="Scan only pages changed since the last scan"
            look="secondary"
            title="Checks only pages edited since the latest report, so it's much quicker and uses fewer AI calls. Use Scan Site after changing your style guide or AI profile."
            ?disabled=${this._isLoading || this._history.length === 0}
            @click=${this.#onClickScanChanges}
          >Scan changes</uui-button>
          <uui-button
            label="Export report"
            look="secondary"
            ?disabled=${!this._result?.reportId || this._isExporting}
            @click=${() => this.#onClickExport(this._result?.reportId)}
          >Export report</uui-button>
        </div>
        ${this._grammarConfigured === false
          ? html`<p class="status-message">Grammar and style checking is off, so scans check spelling only. <a href=${`${wordsmithSectionPath(location.pathname)}/workspace/wordsmith-settings`}>Settings</a> shows how to turn it on.</p>`
          : nothing}
        ${this._isLoading ? this.#renderScanProgress() : nothing}
        ${this._error ? html`<p class="error-message">${this._error}</p>` : nothing}
        ${this.#renderSummary()}
      </uui-box>

      ${this.#renderWarnings()}
      ${this.#renderResults()}
      ${this.#renderHistory()}
      ${this.#renderFixBar()}
    `;
  }

  static override styles = [
    wordsmithStyles,
    css`
      :host {
        display: block;
        padding: var(--uui-size-layout-1);
      }

      uui-box + uui-box {
        margin-top: var(--uui-size-layout-1);
      }

      /* Tables sit edge to edge in their box, like Umbraco's own dashboards. */
      uui-box.flush {
        --uui-box-default-padding: 0;
      }

      /* The whole header opens and closes the box, so it looks clickable; what is inside the box doesn't. */
      uui-box.collapsible {
        cursor: pointer;
      }

      uui-box.collapsible > :not([slot]) {
        cursor: auto;
      }

      .note {
        margin: 0;
        padding: var(--uui-size-space-5, 16px);
      }

      .scan-progress {
        margin-top: var(--uui-size-space-4, 12px);
      }


      .scan-progress uui-progress-bar {
        margin-top: 8px;
        max-width: 480px;
      }

      .report-meta {
        margin-top: var(--uui-size-space-4, 12px);
      }

      wordsmith-warnings {
        margin: var(--uui-size-layout-1) 0;
      }

      .pagination {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: var(--uui-size-space-3, 8px);
        padding: var(--uui-size-space-4, 12px) var(--uui-size-space-5, 16px);
      }

      uui-table-row.active {
        background: var(--uui-color-surface-alt, #f3f5f7);
      }

      uui-table-cell uui-tag {
        margin-left: var(--uui-size-space-2, 6px);
      }
    `,
  ];
}

export default WordsmithDashboardElement;
