import {
  LitElement,
  css,
  customElement,
  html,
  nothing,
  state,
} from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin } from "@umbraco-cms/backoffice/element-api";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT } from "@umbraco-cms/backoffice/document";
import type { GrammarIssue, PageScanResult, ScanResult } from "../services/grammar-checker.types.js";
import { scanNode } from "../services/grammar-checker.client.js";
import { addIgnoredWord, getIgnoredWords } from "../services/ignored-words.client.js";
import { isIgnorableIssue, withoutIgnoredWord } from "../services/scan-result.utils.js";

// Bump this version whenever the ScanResult/GrammarIssue shape changes in a way that would make
// an old cached entry render incorrectly (e.g. renamed/re-valued fields) - it invalidates any
// previously-stored scans instead of showing stale, mismatched data.
const STORAGE_SCHEMA_VERSION = 2;
const STORAGE_KEY_PREFIX = `wordsmith:scan-node:v${STORAGE_SCHEMA_VERSION}:`;

interface StoredScan {
  scannedAt: string;
  result: ScanResult;
}

@customElement("grammar-checker-workspace-view")
export class GrammarCheckerWorkspaceViewElement extends UmbElementMixin(LitElement) {
  @state()
  private _result?: ScanResult;

  @state()
  private _scannedAt?: string;

  @state()
  private _error?: string;

  @state()
  private _contentKey?: string;

  @state()
  private _isLoading = false;

  @state()
  private _canManageIgnoredWords = false;

  override async connectedCallback(): Promise<void> {
    super.connectedCallback();
    // Non-fatal: without this the "Ignore word" buttons just stay hidden.
    getIgnoredWords()
      .then((ignored) => (this._canManageIgnoredWords = ignored.canManage))
      .catch(() => undefined);

    const workspace = await this.getContext(UMB_DOCUMENT_WORKSPACE_CONTEXT);
    this._contentKey = workspace?.getUnique()?.toString();

    // The workspace view is torn down and rebuilt each time its tab is switched away from and
    // back to - restore the last scan for this page from session storage so it isn't lost.
    const stored = this.#loadStoredScan();
    if (stored) {
      this._result = stored.result;
      this._scannedAt = stored.scannedAt;
    }
  }

  #onClickScan = async () => {
    if (!this._contentKey) {
      this._error = "The current page could not be identified for scanning.";
      return;
    }

    this._isLoading = true;
    this._error = undefined;

    try {
      this._result = await scanNode(this._contentKey);
      this._scannedAt = new Date().toISOString();
      this.#saveStoredScan(this._result, this._scannedAt);
    } catch (error) {
      this._error = error instanceof Error ? error.message : "The page scan failed.";
    } finally {
      this._isLoading = false;
    }
  };

  #onClickIgnoreWord = async (word: string) => {
    this._error = undefined;

    try {
      await addIgnoredWord(word);
      if (this._result && this._scannedAt) {
        this._result = withoutIgnoredWord(this._result, word);
        this.#saveStoredScan(this._result, this._scannedAt);
      }
    } catch (error) {
      this._error = error instanceof Error ? error.message : "The word could not be ignored.";
    }
  };

  #renderIgnoreButton(issue: GrammarIssue) {
    return this._canManageIgnoredWords && isIgnorableIssue(issue)
      ? html`<uui-button
          compact
          look="outline"
          label=${`Ignore the word ${issue.originalText} everywhere`}
          @click=${() => this.#onClickIgnoreWord(issue.originalText)}
        >Ignore word</uui-button>`
      : nothing;
  }

  #storageKey(): string | undefined {
    return this._contentKey ? `${STORAGE_KEY_PREFIX}${this._contentKey}` : undefined;
  }

  #loadStoredScan(): StoredScan | undefined {
    const key = this.#storageKey();
    if (!key) {
      return undefined;
    }

    try {
      const raw = sessionStorage.getItem(key);
      return raw ? (JSON.parse(raw) as StoredScan) : undefined;
    } catch {
      // Session storage can be unavailable (private browsing, etc.) - degrade gracefully.
      return undefined;
    }
  }

  #saveStoredScan(result: ScanResult, scannedAt: string): void {
    const key = this.#storageKey();
    if (!key) {
      return;
    }

    try {
      sessionStorage.setItem(key, JSON.stringify({ scannedAt, result } satisfies StoredScan));
    } catch {
      // Ignore storage failures (quota exceeded, disabled, etc.) - the in-memory result still works.
    }
  }

  #formatScannedAt(iso: string): string {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  }

  #renderPage(page: PageScanResult) {
    return html`
      <article class="page-card">
        <div class="page-header">
          <strong>${page.pageName}</strong>
          <span>${page.issueCount} issue${page.issueCount === 1 ? "" : "s"}</span>
        </div>
        <div class="page-meta">
          <span>${page.contentTypeAlias}</span>
          <a href=${page.editPath}>Open node</a>
        </div>
        <div class="issue-list">
          ${page.issues.map(
            (issue) => html`
              <div class="issue-card">
                <div class="issue-topline">
                  <span class="issue-property">${issue.propertyAlias}</span>
                  <span class="issue-type ${issue.issueType}">${issue.issueType}</span>
                  <span class="issue-source issue-source--${issue.source.toLowerCase().replace(".", "-")}">${issue.source}</span>
                </div>
                <p class="issue-message">${issue.message}</p>
                ${issue.originalText
                  ? html`<p class="issue-snippet">Flagged: <span class="issue-flagged-text">${issue.originalText}</span></p>`
                  : nothing}
                <p class="issue-suggestion">Suggestion: <span class="issue-suggested-text">${issue.suggestions[0] ?? "No suggestion provided"}</span></p>
                ${this.#renderIgnoreButton(issue)}
              </div>
            `,
          )}
        </div>
      </article>
    `;
  }

  render() {
    return html`
      <uui-box headline="Page Grammar Scan">
        <p>Scan this node only, including title, subtitle, body, and other text-bearing properties.</p>
        <uui-button
          label="Scan this page"
          look="primary"
          color="default"
          state=${this._isLoading ? "waiting" : undefined}
          ?disabled=${this._isLoading || !this._contentKey}
          @click=${this.#onClickScan}
        >
          Scan this page
        </uui-button>
        ${this._isLoading ? html`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Scanning this page - checking spelling and grammar, this can take a few seconds...</span></p>` : nothing}
        ${!this._isLoading && this._scannedAt
          ? html`<p class="status-message">Last scanned: ${this.#formatScannedAt(this._scannedAt)}</p>`
          : nothing}
        ${this._error ? html`<p class="error-message">${this._error}</p>` : nothing}
        ${this._result
          ? html`
              <div class="summary-grid">
                <div class="summary-card"><span class="summary-label">Issues found</span><strong>${this._result.totalIssues}</strong></div>
                <div class="summary-card"><span class="summary-label">Fields checked</span><strong>${this._result.totalPropertiesChecked}</strong></div>
              </div>
            `
          : nothing}
        ${this._result?.warnings.length
          ? html`<ul class="warnings">${this._result.warnings.map((warning) => html`<li>${warning}</li>`)}</ul>`
          : nothing}
        ${this._result?.pages.map((page) => this.#renderPage(page))}
      </uui-box>
    `;
  }

  static styles = css`
    :host {
      display: block;
      padding: var(--uui-size-layout-1);
    }

    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 12px;
      margin: 16px 0;
    }

    .summary-card,
    .page-card,
    .issue-card {
      border: 1px solid #d6dde5;
      border-radius: 10px;
      padding: 14px;
      background: #fff;
    }

    .summary-label {
      display: block;
      color: #53606c;
      font-size: 12px;
      margin-bottom: 6px;
      text-transform: uppercase;
    }

    .page-card {
      margin-top: 16px;
    }

    .page-header,
    .page-meta {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .issue-topline {
      display: grid;
      grid-template-columns: 1fr max-content max-content;
      align-items: center;
      gap: 12px;
    }

    .page-meta,
    .issue-message,
    .issue-snippet,
    .issue-suggestion {
      margin-top: 8px;
    }

    .page-meta,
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

    .issue-list {
      display: grid;
      gap: 12px;
      margin-top: 12px;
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

    .issue-card uui-button {
      margin-top: 8px;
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

    .warnings {
      margin: 16px 0 0;
      padding-left: 20px;
    }

    .error-message {
      color: #a61b1b;
      font-weight: 600;
    }
  `;
}

export default GrammarCheckerWorkspaceViewElement;
