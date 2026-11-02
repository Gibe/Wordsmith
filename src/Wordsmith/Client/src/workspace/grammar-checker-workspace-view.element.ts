import {
  LitElement,
  css,
  customElement,
  html,
  nothing,
  state,
} from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin } from "@umbraco-cms/backoffice/element-api";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT, type UmbDocumentWorkspaceContext } from "@umbraco-cms/backoffice/document";
import { umbOpenModal } from "@umbraco-cms/backoffice/modal";
import { UMB_NOTIFICATION_CONTEXT } from "@umbraco-cms/backoffice/notification";
import { UmbVariantId } from "@umbraco-cms/backoffice/variant";
import type { ScanResult } from "../services/grammar-checker.types.js";
import { scanNode } from "../services/grammar-checker.client.js";
import { addIgnoredWord, getIgnoredWords } from "../services/ignored-words.client.js";
import "../components/fix-bar.element.js";
import type { AddFixDetail } from "../components/issues-table.element.js";
import { applyFixesToValues, changedValues } from "../services/fix-locator.js";
import { isFixable, refreshChoices, suggestionsFor, toFixChoice, toFixRequest, type FixChoice } from "../services/fix-basket.js";
import { flattenIssues, withOccurrenceIndexes, withoutIssues, type IssueRow } from "../services/issue-rows.js";
import { withoutIgnoredWord } from "../services/scan-result.utils.js";
import "../components/issues-table.element.js";
import { wordsmithStyles } from "../components/wordsmith-styles.js";
import { WORDSMITH_PREVIEW_FIXES_MODAL } from "./preview-fixes-modal.token.js";

// Bump this version whenever the ScanResult/GrammarIssue shape changes in a way that would make
// an old cached entry render incorrectly (e.g. renamed/re-valued fields) - it invalidates any
// previously-stored scans instead of showing stale, mismatched data.
const STORAGE_SCHEMA_VERSION = 2;
const STORAGE_KEY_PREFIX = `wordsmith:scan-node:v${STORAGE_SCHEMA_VERSION}:`;

/** Elapsed time is only worth showing once a scan has been going for a little while. */
const SHOW_ELAPSED_AFTER_SECONDS = 5;

interface StoredScan {
  scannedAt: string;
  result: ScanResult;
}

/**
 * The "Grammar" tab on a document: scan just this page and read the issues as a table - the same table
 * the whole-site results use, without the Page column.
 */
@customElement("grammar-checker-workspace-view")
export class GrammarCheckerWorkspaceViewElement extends UmbElementMixin(LitElement) {
  @state()
  private _result?: ScanResult;

  // The result flattened into table rows; kept in step with `_result` (see #setResult).
  @state()
  private _rows: Array<IssueRow> = [];

  @state()
  private _scannedAt?: string;

  @state()
  private _error?: string;

  @state()
  private _contentKey?: string;

  @state()
  private _isLoading = false;

  @state()
  private _elapsedSeconds = 0;

  @state()
  private _canManageIgnoredWords = false;

  // The fixes the user has added, keyed by results-table row id.
  @state()
  private _fixes: ReadonlyMap<string, FixChoice> = new Map();

  // The open document's editor state: its current values, including edits that aren't saved yet.
  #workspace?: UmbDocumentWorkspaceContext;

  override async connectedCallback(): Promise<void> {
    super.connectedCallback();

    // Non-fatal: without this the "Ignore word" buttons just stay hidden.
    getIgnoredWords()
      .then((ignored) => (this._canManageIgnoredWords = ignored.canManage))
      .catch(() => undefined);

    const workspace = await this.getContext(UMB_DOCUMENT_WORKSPACE_CONTEXT);
    this.#workspace = workspace;
    this._contentKey = workspace?.getUnique()?.toString();

    // The workspace view is torn down and rebuilt each time its tab is switched away from and
    // back to - restore the last scan for this page from session storage so it isn't lost.
    const stored = this.#loadStoredScan();
    if (stored) {
      this.#setResult(stored.result);
      this._scannedAt = stored.scannedAt;
    }
  }

  #setResult(result?: ScanResult) {
    this._result = result;
    this._rows = flattenIssues(result);

    // A fix for an issue that is no longer in the results (ignored, or applied) has nothing to apply to, and the
    // rest take the issue's current occurrence number.
    this._fixes = refreshChoices(this._rows, this._fixes);
  }

  /** A new scan means new issues: the basket belongs to the results it was filled from. */
  #startFromScratch(result?: ScanResult) {
    this._fixes = new Map();
    this.#setResult(result);
  }

  #onClickScan = async () => {
    if (!this._contentKey) {
      this._error = "The current page could not be identified for scanning.";
      return;
    }

    this._isLoading = true;
    this._error = undefined;
    this._elapsedSeconds = 0;

    const startedAt = Date.now();
    const timer = setInterval(() => (this._elapsedSeconds = Math.round((Date.now() - startedAt) / 1000)), 1000);

    try {
      this.#startFromScratch(await scanNode(this._contentKey));
      this._scannedAt = new Date().toISOString();
      this.#saveStoredScan(this._result!, this._scannedAt);
    } catch (error) {
      this._error = error instanceof Error ? error.message : "The page scan failed.";
    } finally {
      clearInterval(timer);
      this._isLoading = false;
    }
  };

  async #onIgnoreWord(word: string) {
    this._error = undefined;

    try {
      await addIgnoredWord(word);
      if (this._result && this._scannedAt) {
        this.#setResult(withoutIgnoredWord(this._result, word));
        this.#saveStoredScan(this._result, this._scannedAt);
      }
    } catch (error) {
      this._error = error instanceof Error ? error.message : "The word could not be ignored.";
    }
  }

  #onAddFixes(details: Array<AddFixDetail>) {
    const next = new Map(this._fixes);
    for (const detail of details) {
      next.set(detail.row.id, toFixChoice(detail.row, detail.suggestion));
    }
    this._fixes = next;
  }

  #onAddFix(detail: AddFixDetail) {
    this._fixes = new Map(this._fixes).set(detail.row.id, toFixChoice(detail.row, detail.suggestion));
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

  /**
   * Puts the added fixes into the open editor, as changes the author then saves or publishes with the page's
   * own buttons. That keeps their unsaved edits, and leaves saving, validation and permissions to Umbraco.
   */
  async #onApplyFixes() {
    const workspace = this.#workspace;
    const fixes = [...this._fixes.values()];
    if (!workspace || fixes.length === 0) {
      return;
    }

    // Fixes apply to what is in the editor now, which may differ from the saved page the scan read.
    // The rest of the issues on this page are told what their occurrence numbers become once these are applied.
    const others = this._rows.filter((row) => isFixable(row.issue) && !this._fixes.has(row.id));
    const result = applyFixesToValues(
      workspace.getValues() ?? [],
      fixes.map(toFixRequest),
      others.map((row) => toFixRequest(toFixChoice(row, suggestionsFor(row.issue)[0]))),
    );

    try {
      await umbOpenModal(this, WORDSMITH_PREVIEW_FIXES_MODAL, { data: { changes: result.changes, failed: result.failed } });
    } catch {
      return; // Cancelled: nothing was changed.
    }

    for (const { alias, value } of changedValues(result)) {
      await workspace.setPropertyValue(alias, value, UmbVariantId.CreateInvariant());
    }

    if (this._result && this._scannedAt && result.applied.length > 0) {
      const rebased = new Map(result.rebased.map((entry) => [entry.id, entry.occurrenceIndex]));
      this.#setResult(withoutIssues(withOccurrenceIndexes(this._result, rebased), new Set(result.applied)));
      this.#saveStoredScan(this._result, this._scannedAt);
    }

    const count = result.applied.length;
    if (count > 0) {
      void this.#notify(
        "positive",
        `Applied ${count} fix${count === 1 ? "" : "es"} to the editor. Save or publish the page to keep ${count === 1 ? "it" : "them"}.`,
      );
    }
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

  #renderResults() {
    return html`
      <uui-box headline="Results" class="flush">
        ${this._result
          ? html`<div slot="header">${this._rows.length} issue${this._rows.length === 1 ? "" : "s"} on this page</div>`
          : nothing}
        ${!this._result
          ? html`<p class="note">Scan this page to see its spelling and grammar issues here.</p>`
          : this._rows.length === 0
            ? html`<p class="note">No spelling or grammar issues found on this page.</p>`
            : html`<wordsmith-issues-table
                show-fixes
                ?can-ignore=${this._canManageIgnoredWords}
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

  override render() {
    const elapsed = this._elapsedSeconds >= SHOW_ELAPSED_AFTER_SECONDS ? ` (${this._elapsedSeconds}s)` : "";

    return html`
      <uui-box headline="Page Grammar Scan">
        <div slot="header">Spelling and grammar review of this page's text</div>
        <div class="actions">
          <uui-button
            label="Scan this page"
            look="primary"
            color="default"
            state=${this._isLoading ? "waiting" : undefined}
            ?disabled=${this._isLoading || !this._contentKey}
            @click=${this.#onClickScan}
          >Scan this page</uui-button>
        </div>
        ${this._isLoading
          ? html`<p class="status-message loading-message" role="status"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Scanning this page - checking spelling and grammar, this can take a little while${elapsed}...</span></p>`
          : nothing}
        ${this._error ? html`<p class="error-message">${this._error}</p>` : nothing}
        ${this._result
          ? html`
              <div class="report-meta">
                ${this._scannedAt ? html`<span>Last scanned ${this.#formatScannedAt(this._scannedAt)}</span>` : nothing}
              </div>
              <div class="summary-grid">
                <div class="summary-card"><span class="summary-label">Issues found</span><strong>${this._result.totalIssues}</strong></div>
                <div class="summary-card"><span class="summary-label">Fields checked</span><strong>${this._result.totalPropertiesChecked}</strong></div>
              </div>
            `
          : nothing}
      </uui-box>

      ${this._result?.warnings.length
        ? html`
            <uui-box headline="Warnings">
              <ul class="warnings">${this._result.warnings.map((warning) => html`<li>${warning}</li>`)}</ul>
            </uui-box>
          `
        : nothing}
      ${this.#renderResults()}
      <wordsmith-fix-bar
        .count=${this._fixes.size}
        .total=${this._rows.filter((row) => isFixable(row.issue)).length}
        @clear=${() => (this._fixes = new Map())}
        @apply=${() => this.#onApplyFixes()}
      ></wordsmith-fix-bar>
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

      /* The table sits edge to edge in its box, like Umbraco's own dashboards. */
      uui-box.flush {
        --uui-box-default-padding: 0;
      }

      .note {
        margin: 0;
        padding: var(--uui-size-space-5, 16px);
        color: var(--uui-color-text-alt, #53606c);
      }

      .loading-message,
      .report-meta {
        margin-top: var(--uui-size-space-4, 12px);
      }

      .warnings {
        margin: 0;
        padding-left: 20px;
      }
    `,
  ];
}

export default GrammarCheckerWorkspaceViewElement;
