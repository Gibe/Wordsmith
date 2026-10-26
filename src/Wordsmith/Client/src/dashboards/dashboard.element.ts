import {
  LitElement,
  css,
  customElement,
  html,
  nothing,
  state,
} from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin } from "@umbraco-cms/backoffice/element-api";
import type {
  GrammarIssue,
  GrammarStatus,
  IgnoredWords,
  PageScanResult,
  ScanProgress,
  ScanReportSummary,
  ScanResult,
} from "../services/grammar-checker.types.js";
import {
  exportReport,
  getGrammarStatus,
  getReport,
  listReports,
  getScanProgress,
  scanSite,
} from "../services/grammar-checker.client.js";
import { addIgnoredWord, getIgnoredWords, removeIgnoredWord } from "../services/ignored-words.client.js";
import { isIgnorableIssue, withoutIgnoredWord } from "../services/scan-result.utils.js";
import { describeScanProgress, newScanId } from "../services/scan-progress.js";

@customElement("wordsmith-dashboard")
export class WordsmithDashboardElement extends UmbElementMixin(LitElement) {
  @state()
  private _result?: ScanResult;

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
  private _grammarStatus?: GrammarStatus;

  @state()
  private _grammarStatusError?: string;

  @state()
  private _ignoredWords: IgnoredWords = { words: [], canManage: false };

  @state()
  private _ignoredWordInput = "";

  @state()
  private _ignoredWordsError?: string;

  override connectedCallback(): void {
    super.connectedCallback();
    void this.#loadHistory(true);
    void this.#loadGrammarStatus();
    void this.#loadIgnoredWords();
  }

  async #loadIgnoredWords() {
    try {
      this._ignoredWords = await getIgnoredWords();
    } catch (error) {
      this._ignoredWordsError = error instanceof Error ? error.message : "The ignored words could not be loaded.";
    }
  }

  async #changeIgnoredWords(change: () => Promise<IgnoredWords>, onSuccess?: () => void) {
    this._ignoredWordsError = undefined;

    try {
      this._ignoredWords = await change();
      onSuccess?.();
    } catch (error) {
      this._ignoredWordsError = error instanceof Error ? error.message : "The ignore list could not be updated.";
    }
  }

  #onClickIgnoreWord = (word: string) =>
    this.#changeIgnoredWords(
      () => addIgnoredWord(word),
      () => {
        if (this._result) {
          this._result = withoutIgnoredWord(this._result, word);
        }
      },
    );

  #onClickAddIgnoredWord = () => {
    const word = this._ignoredWordInput.trim();
    if (!word) {
      return;
    }

    return this.#changeIgnoredWords(
      () => addIgnoredWord(word),
      () => {
        this._ignoredWordInput = "";
        if (this._result) {
          this._result = withoutIgnoredWord(this._result, word);
        }
      },
    );
  };

  #renderIgnoredWords() {
    const { words, canManage } = this._ignoredWords;

    return html`
      <uui-box headline="Ignored Words">
        <div slot="header">Words the spell checker never flags - brand names, people, products, jargon</div>
        ${this._ignoredWordsError ? html`<p class="error-message">${this._ignoredWordsError}</p>` : nothing}
        ${canManage
          ? html`
              <div class="ignored-word-form">
                <uui-input
                  label="Word to ignore"
                  placeholder="Add a word..."
                  .value=${this._ignoredWordInput}
                  @input=${(event: Event) => (this._ignoredWordInput = (event.target as HTMLInputElement).value)}
                  @keydown=${(event: KeyboardEvent) => event.key === "Enter" && this.#onClickAddIgnoredWord()}
                ></uui-input>
                <uui-button label="Add word" look="secondary" ?disabled=${!this._ignoredWordInput.trim()} @click=${this.#onClickAddIgnoredWord}>
                  Add
                </uui-button>
              </div>
            `
          : html`<p class="status-message">Only administrators can change the ignore list.</p>`}
        ${words.length === 0
          ? html`<p class="status-message">No words are being ignored.</p>`
          : html`
              <ul class="ignored-word-list">
                ${words.map(
                  (word) => html`
                    <li>
                      <span>${word}</span>
                      ${canManage
                        ? html`<button
                            type="button"
                            class="ignored-word-remove"
                            title=${`Stop ignoring "${word}"`}
                            aria-label=${`Stop ignoring ${word}`}
                            @click=${() => this.#changeIgnoredWords(() => removeIgnoredWord(word))}
                          ><uui-icon name="icon-wrong"></uui-icon></button>`
                        : nothing}
                    </li>
                  `,
                )}
              </ul>
            `}
      </uui-box>
    `;
  }

  #renderIgnoreButton(issue: GrammarIssue) {
    return this._ignoredWords.canManage && isIgnorableIssue(issue)
      ? html`<uui-button
          compact
          look="outline"
          label=${`Ignore the word ${issue.originalText} everywhere`}
          @click=${() => this.#onClickIgnoreWord(issue.originalText)}
        >Ignore word</uui-button>`
      : nothing;
  }

  async #loadHistory(selectLatest: boolean) {
    this._isHistoryLoading = true;
    this._historyError = undefined;

    try {
      this._history = await listReports();
      if (selectLatest && this._history.length > 0) {
        this._result = await getReport(this._history[0].reportId);
      }
    } catch (error) {
      this._historyError = error instanceof Error ? error.message : "The report history failed to load.";
    } finally {
      this._isHistoryLoading = false;
    }
  }

  async #loadGrammarStatus() {
    this._grammarStatusError = undefined;

    try {
      this._grammarStatus = await getGrammarStatus();
    } catch (error) {
      // Non-fatal: the scan/report UI still works with spelling-only checks
      // even if this status endpoint isn't available yet.
      this._grammarStatusError = error instanceof Error ? error.message : "The grammar provider status could not be loaded.";
    }
  }

  #onClickScan = async (event: Event) => {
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
      this._result = await scanSite(scanId);
      await this.#loadHistory(false);
      buttonElement.state = "success";
    } catch (error) {
      this._error = error instanceof Error ? error.message : "The scan failed.";
      buttonElement.state = "failed";
    } finally {
      clearInterval(pollTimer);
      this._isLoading = false;
    }
  };

  #renderScanProgress() {
    const { message, percent } = describeScanProgress(this._scanProgress, this._scanElapsedSeconds);

    return html`
      <div class="scan-progress" role="status" aria-live="polite">
        <p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>${message}</span></p>
        ${percent !== undefined ? html`<uui-progress-bar .progress=${percent}></uui-progress-bar>` : nothing}
      </div>
    `;
  }

  #onClickOpenReport = async (event: Event, reportId: string) => {
    const buttonElement = event.currentTarget as HTMLElement & { state?: string };
    buttonElement.state = "waiting";
    this._error = undefined;

    try {
      this._result = await getReport(reportId);
      buttonElement.state = undefined;

      // The summary sits at the top of the page and the page-by-page results below the whole
      // history list, so without this nothing visibly changes when you click View further down.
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

  #renderGrammarStatus() {
    return html`
      <uui-box headline="Grammar Provider">
        <div slot="header">Spelling always runs locally; grammar/style checking is powered by Umbraco.AI</div>
        ${this._grammarStatusError
          ? html`<p class="status-message">Grammar provider status is unavailable right now (${this._grammarStatusError}). Spelling checks still work.</p>`
          : this._grammarStatus
            ? this._grammarStatus.configured
              ? html`<p class="status-ok">Grammar checking: <strong>enabled</strong> via ${this._grammarStatus.provider}.</p>`
              : html`
                  <p class="status-warning">
                    Grammar checking: <strong>not configured</strong> - spelling-only checks are active.
                  </p>
                  <p>
                    An admin can enable it in <a href="/umbraco/section/settings" target="_blank" rel="noreferrer noopener">Settings &rarr; AI</a>:
                    create a Connection (API key for your AI provider of choice), then a Profile aliased
                    <code>wordsmith-grammar-check</code>.
                  </p>
                `
            : html`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading grammar provider status...</span></p>`}
      </uui-box>
    `;
  }

  #renderSummary() {
    if (!this._result) {
      return html`<p>Run a scan to review spelling and grammar issues across your site.</p>`;
    }

    return html`
      <div class="report-meta">
        <span>${this.#isLatestReport() ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt
          ? html`<span>Scanned ${this.#formatDate(this._result.createdAt)}</span>`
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

    return html`
      <uui-box headline="Warnings">
        <ul class="warnings">
          ${this._result.warnings.map((warning: string) => html`<li>${warning}</li>`) }
        </ul>
      </uui-box>
    `;
  }

  #renderHistory() {
    return html`
      <uui-box headline="Scan History">
        ${this._isHistoryLoading ? html`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>` : nothing}
        ${this._historyError ? html`<p class="error-message">${this._historyError}</p>` : nothing}
        ${this._history.length === 0 && !this._isHistoryLoading
          ? html`<p>No saved reports yet. Run your first site scan to create one.</p>`
          : nothing}
        <div class="history-list">
          ${this._history.map(
            (report) => html`
              <article class="history-card ${this._result?.reportId === report.reportId ? "active" : ""}">
                <div>
                  <strong>${this.#formatDate(report.createdAt)}</strong>
                  <p class="history-meta">
                    ${report.totalIssues} issue${report.totalIssues === 1 ? "" : "s"} across
                    ${report.pageCount} page${report.pageCount === 1 ? "" : "s"}
                  </p>
                </div>
                <div class="history-actions">
                  <uui-button compact label="View report" look="secondary" @click=${(event: Event) => this.#onClickOpenReport(event, report.reportId)}>
                    View
                  </uui-button>
                  <uui-button compact label="Export report" look="placeholder" @click=${() => this.#onClickExport(report.reportId)}>
                    Export report
                  </uui-button>
                </div>
              </article>
            `,
          )}
        </div>
      </uui-box>
    `;
  }

  #renderReportSidebar() {
    return html`
      <uui-box headline="Pages in report">
        ${!this._result?.pages.length
          ? html`<p class="sidebar-empty">Run or open a report to see reported pages here.</p>`
          : html`
              <nav class="page-nav" aria-label="Reported pages">
                ${this._result.pages.map(
                  (page: PageScanResult) => html`
                    <article class="page-nav-card">
                      <a class="page-nav-link" href=${`#page-${page.pageId}`}>${page.pageName}</a>
                      <div class="page-nav-meta">
                        <span>${page.issueCount} issue${page.issueCount === 1 ? "" : "s"}</span>
                        <a class="node-link" href=${page.editPath}>Open node</a>
                      </div>
                    </article>
                  `,
                )}
              </nav>
            `}
      </uui-box>
    `;
  }

  #renderPage(page: PageScanResult) {
    return html`
      <uui-box id=${`page-${page.pageId}`} headline=${page.pageName}>
        <div slot="header" class="page-header">
          <span>${page.issueCount} issue${page.issueCount === 1 ? "" : "s"}</span>
          <a class="node-link" href=${page.editPath}>Open node</a>
        </div>
        <div class="page-meta">
          <span>Node ID: ${page.pageId}</span>
          <span>Content type: ${page.contentTypeAlias}</span>
        </div>
        <div class="issue-list">
          ${page.issues.map(
            (issue) => html`
              <article class="issue-card">
                <div class="issue-topline">
                  <span class="issue-property">${issue.propertyAlias}</span>
                  <span class="issue-type ${issue.issueType}">${issue.issueType}</span>
                  <span class="issue-source issue-source--${issue.source.toLowerCase().replace(".", "-")}">${issue.source}</span>
                </div>
                <p class="issue-message">${issue.message}</p>
                ${issue.originalText
                  ? html`<p class="issue-snippet">Flagged: <span class="issue-flagged-text">${issue.originalText}</span></p>`
                  : nothing}
                <p class="issue-suggestion">
                  Suggestion: <span class="issue-suggested-text">${issue.suggestions[0] ?? "No suggestion provided"}</span>
                </p>
                ${this.#renderIgnoreButton(issue)}
              </article>
            `,
          )}
        </div>
      </uui-box>
    `;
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

  render() {
    return html`
      <div class="layout">
        <aside class="layout-sidebar">
          ${this.#renderReportSidebar()}
        </aside>

        <div class="layout-main">
          ${this.#renderGrammarStatus()}

          <uui-box id="site-scan" headline="Site Content Scan">
            <div slot="header">Spelling (Hunspell) and grammar/style (Umbraco.AI) review, with saved reporting</div>
            <p>
              Scan text-bearing content properties, review saved reports, and export report files
              for follow-up tracking.
            </p>
            <div class="primary-actions">
              <uui-button
                label="Scan site"
                color="default"
                look="primary"
                state=${this._isLoading ? "waiting" : undefined}
                ?disabled=${this._isLoading}
                @click=${this.#onClickScan}
              >
                Scan Site
              </uui-button>
              <uui-button
                label="Export report"
                look="secondary"
                ?disabled=${!this._result?.reportId || this._isExporting}
                @click=${() => this.#onClickExport(this._result?.reportId)}>
                Export report
              </uui-button>
            </div>
            ${this._isLoading ? this.#renderScanProgress() : nothing}
            ${this._error ? html`<p class="error-message">${this._error}</p>` : nothing}
            ${this.#renderSummary()}
          </uui-box>

          ${this.#renderIgnoredWords()}
          ${this.#renderHistory()}
          ${this.#renderWarnings()}
          ${this._result?.pages.map((page: PageScanResult) => this.#renderPage(page))}
        </div>
      </div>
    `;
  }

  static styles = [
    css`
      :host {
        display: block;
        padding: var(--uui-size-layout-1);
      }

      .layout {
        display: grid;
        gap: var(--uui-size-layout-1);
        grid-template-columns: minmax(250px, 300px) minmax(0, 1fr);
        align-items: start;
      }

      .layout-sidebar {
        position: sticky;
        top: var(--uui-size-layout-1);
      }

      .layout-main {
        min-width: 0;
      }

      uui-box {
        margin-bottom: var(--uui-size-layout-1);
      }

      .primary-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 12px;
      }

      .report-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        color: #53606c;
        font-size: 13px;
        margin-top: 16px;
      }

      .summary-grid {
        display: grid;
        gap: 12px;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        margin-top: 16px;
      }

      .summary-card {
        background: #f5f7fa;
        border-radius: 10px;
        padding: 14px;
      }

      .summary-label {
        display: block;
        color: #53606c;
        font-size: 12px;
        margin-bottom: 6px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .history-list,
      .page-nav,
      .issue-list {
        display: grid;
        gap: 12px;
      }

      .history-card,
      .page-nav-card {
        border: 1px solid #d6dde5;
        border-radius: 10px;
        padding: 14px;
        background: #fff;
      }

      .history-card {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
      }

      .history-card.active {
        border-color: #2152a3;
        background: #f5f8ff;
      }

      .history-meta,
      .page-nav-meta,
      .sidebar-empty {
        color: #53606c;
        font-size: 13px;
      }

      .history-meta {
        margin: 6px 0 0;
      }

      .page-nav-link {
        color: #172a3a;
        font-weight: 700;
        text-decoration: none;
      }

      .page-nav-link:hover,
      .node-link:hover {
        text-decoration: underline;
      }

      .page-nav-meta {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        margin-top: 8px;
      }

      .history-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }

      .page-header {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .page-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        color: #53606c;
        font-size: 13px;
        margin-bottom: 16px;
      }

      .scan-progress uui-progress-bar {
        margin-top: 8px;
        max-width: 480px;
      }

      .ignored-word-form {
        display: flex;
        gap: 8px;
        margin-bottom: 12px;
      }

      .ignored-word-form uui-input {
        flex: 1;
      }

      .ignored-word-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .ignored-word-list li {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        border: 1px solid #d6dde5;
        border-radius: 999px;
        background: #f3f5f7;
        padding: 4px 6px 4px 14px;
      }

      .ignored-word-remove {
        display: inline-grid;
        place-items: center;
        width: 20px;
        height: 20px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: #53606c;
        cursor: pointer;
        font-size: 11px;
      }

      .ignored-word-remove:hover,
      .ignored-word-remove:focus-visible {
        background: #d6dde5;
        color: #a61b1b;
      }

      .issue-card uui-button {
        margin-top: 8px;
      }

      .issue-card {
        border: 1px solid #d6dde5;
        border-radius: 10px;
        padding: 14px;
        background: #fff;
      }

      .issue-topline {
        display: grid;
        grid-template-columns: 1fr max-content max-content;
        align-items: center;
        gap: 12px;
        margin-bottom: 8px;
      }

      .issue-property {
        font-weight: 700;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .issue-type,
      .issue-source {
        border-radius: 999px;
        font-size: 12px;
        padding: 2px 10px;
        text-transform: capitalize;
        text-align: center;
        width: 90px;
      }

      .issue-type.grammar {
        background: #e6f0ff;
        color: #224d8f;
      }

      .issue-type.spelling {
        background: #fdebd2;
        color: #8a4b00;
      }

      .issue-type.style {
        background: #e9f8ef;
        color: #21613c;
      }

      .issue-type.other {
        background: #eff2f5;
        color: #495865;
      }

      .issue-source--hunspell {
        background: #fbe0e0;
        color: #8a2626;
      }

      .issue-source--umbraco-ai {
        background: #e6f0ff;
        color: #224d8f;
      }

      .issue-message,
      .issue-snippet,
      .issue-suggestion {
        margin: 8px 0 0;
      }

      .issue-snippet {
        color: #2d3b45;
      }

      .issue-flagged-text {
        color: #a61b1b;
        font-family: Consolas, monospace;
        text-decoration: line-through;
        text-decoration-color: #a61b1b88;
      }

      .issue-suggested-text {
        color: #1c7a3c;
        font-weight: 700;
        font-family: Consolas, monospace;
      }

      .node-link {
        color: #2152a3;
        text-decoration: none;
      }

      .status-message {
        color: #53606c;
      }

      .loading-message {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .loading-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        line-height: 0;
      }

      .loading-icon uui-loader-circle {
        display: block;
        margin: 0;
        font-size: 16px;
        --uui-loader-circle-size: 16px;
      }

      .status-ok {
        color: #1b6a44;
        font-weight: 600;
      }

      .status-warning {
        color: #8a4b00;
      }

      .error-message {
        color: #a61b1b;
        font-weight: 600;
      }

      .warnings {
        margin: 0;
        padding-left: 20px;
      }

      @media (max-width: 1100px) {
        .layout {
          grid-template-columns: 1fr;
        }

        .layout-sidebar {
          position: static;
        }
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "wordsmith-dashboard": WordsmithDashboardElement;
  }
}

export default WordsmithDashboardElement;
