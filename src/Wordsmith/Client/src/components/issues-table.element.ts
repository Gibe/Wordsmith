import {
  LitElement,
  css,
  customElement,
  html,
  nothing,
  property,
  repeat,
  state,
} from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin } from "@umbraco-cms/backoffice/element-api";
import { isFixable, suggestionsFor } from "../services/fix-basket.js";
import { pageCount, pageSlice, type IssueRow } from "../services/issue-rows.js";
import { isIgnorableIssue } from "../services/scan-result.utils.js";
import { wordsmithStyles } from "./wordsmith-styles.js";

/** The detail of the `add-fix` event: the row, and the suggestion chosen for it. */
export interface AddFixDetail {
  row: IssueRow;
  suggestion: string;
}

/** "Umbraco.AI" -> "umbraco-ai": a value that is safe to use as part of a CSS class name. */
function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

/**
 * The results of a scan as an Umbraco-style table, one issue per row, with paging for large reports.
 * Used for the whole-site results (with a Page column) and for a single page on the node's Grammar tab
 * (without).
 *
 * It only reports what the reader asks for, and its parent does the work:
 * - `ignore-word` (detail: the flagged word) when an admin clicks "Ignore word";
 * - `add-fix` (detail: `AddFixDetail`) and `remove-fix` (detail: the row id) when fixes are shown;
 * - `add-fixes` (detail: `Array<AddFixDetail>`) for the "Add all" buttons: every fix not yet added, for the
 *   whole report or for one page.
 */
@customElement("wordsmith-issues-table")
export class WordsmithIssuesTableElement extends UmbElementMixin(LitElement) {
  @property({ attribute: false })
  public rows: Array<IssueRow> = [];

  /** Show a Page column (the whole-site results) - off for a single page. */
  @property({ type: Boolean, attribute: "show-page" })
  public showPage = false;

  /** Show "Ignore word" buttons. Only admins may change the ignore list, so the parent decides. */
  @property({ type: Boolean, attribute: "can-ignore" })
  public canIgnore = false;

  /** Show "Add fix" buttons, for applying suggestions to the content. */
  @property({ type: Boolean, attribute: "show-fixes" })
  public showFixes = false;

  /** The fixes already added: row id -> the suggestion chosen. */
  @property({ attribute: false })
  public fixes: ReadonlyMap<string, string> = new Map();

  @property({ type: Number, attribute: "page-size" })
  public pageSize = 25;

  @state()
  private _page = 1;

  // The rows each page could have a fix added for, so a page's "Add all" knows whether it's worth showing.
  #fixableByPage: ReadonlyMap<string, Array<IssueRow>> = new Map();

  // The suggestion picked for a row that hasn't been added yet.
  @state()
  private _choices: ReadonlyMap<string, string> = new Map();

  protected override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has("rows")) {
      const byPage = new Map<string, Array<IssueRow>>();
      for (const row of this.rows.filter((candidate) => isFixable(candidate.issue))) {
        byPage.set(row.pageId, [...(byPage.get(row.pageId) ?? []), row]);
      }
      this.#fixableByPage = byPage;
    }

    if (changed.has("rows") || changed.has("pageSize")) {
      // Rows change when a word is ignored or a new report is opened: stay on the same page where
      // there is one, rather than jumping back to the start or stranding the reader past the end.
      this._page = Math.min(this._page, pageCount(this.rows.length, this.pageSize));
    }
  }

  #onPageChange = (event: Event) => {
    this._page = (event.target as HTMLElement & { current: number }).current;
  };

  #emit<T>(name: string, detail: T) {
    this.dispatchEvent(new CustomEvent<T>(name, { detail, bubbles: true, composed: true }));
  }

  #chosenSuggestion(row: IssueRow): string {
    const suggestions = suggestionsFor(row.issue);
    const chosen = this.fixes.get(row.id) ?? this._choices.get(row.id);
    return chosen && suggestions.includes(chosen) ? chosen : suggestions[0];
  }

  /** The fixes still to add among `rows`, each with the suggestion currently chosen for it. */
  #notYetAdded(rows: ReadonlyArray<IssueRow>): Array<AddFixDetail> {
    return rows
      .filter((row) => isFixable(row.issue) && !this.fixes.has(row.id))
      .map((row) => ({ row, suggestion: this.#chosenSuggestion(row) }));
  }

  #addAll(rows: ReadonlyArray<IssueRow>) {
    const details = this.#notYetAdded(rows);
    if (details.length > 0) {
      this.#emit<Array<AddFixDetail>>("add-fixes", details);
    }
  }

  #onChooseSuggestion(row: IssueRow, suggestion: string) {
    this._choices = new Map(this._choices).set(row.id, suggestion);

    // Already in the basket: switching suggestion switches the fix.
    if (this.fixes.has(row.id)) {
      this.#emit<AddFixDetail>("add-fix", { row, suggestion });
    }
  }

  #renderSuggestion(row: IssueRow) {
    const suggestions = suggestionsFor(row.issue);

    if (this.showFixes && suggestions.length > 1) {
      const chosen = this.#chosenSuggestion(row);
      return html`<uui-select
        label=${`Suggestion for ${row.issue.originalText}`}
        .options=${suggestions.map((suggestion) => ({ name: suggestion, value: suggestion, selected: suggestion === chosen }))}
        @change=${(event: Event) => this.#onChooseSuggestion(row, (event.target as HTMLSelectElement).value)}
      ></uui-select>`;
    }

    return suggestions[0] ? html`<span class="suggested">${suggestions[0]}</span>` : html`<span class="muted">-</span>`;
  }

  #renderActions(row: IssueRow) {
    const { issue } = row;
    const added = this.fixes.has(row.id);

    return html`
      <uui-table-cell class="actions">
        ${this.showFixes && isFixable(issue)
          ? added
            ? html`<uui-button
                compact
                look="primary"
                color="positive"
                label=${`Remove the fix for ${issue.originalText}`}
                @click=${() => this.#emit("remove-fix", row.id)}
              ><uui-icon name="icon-check"></uui-icon> Added</uui-button>`
            : html`<uui-button
                compact
                look="outline"
                color="positive"
                label=${`Add the fix for ${issue.originalText}`}
                @click=${() => this.#emit<AddFixDetail>("add-fix", { row, suggestion: this.#chosenSuggestion(row) })}
              >Add fix</uui-button>`
          : nothing}
        ${this.canIgnore && isIgnorableIssue(issue)
          ? html`<uui-button
              compact
              look="outline"
              label=${`Ignore the word ${issue.originalText} everywhere`}
              @click=${() => this.#emit("ignore-word", issue.originalText)}
            >Ignore word</uui-button>`
          : nothing}
      </uui-table-cell>
    `;
  }

  // A row above a page's first issue, with the page's name and a button that adds every fix on that page.
  #renderPageGroupRow(row: IssueRow) {
    const pageRows = this.#fixableByPage.get(row.pageId) ?? [];
    if (!this.showFixes || pageRows.length < 2) {
      return nothing;
    }

    const remaining = this.#notYetAdded(pageRows).length;

    return html`
      <uui-table-row class="page-group">
        <uui-table-cell><a href=${row.editPath}>${row.pageName}</a></uui-table-cell>
        <uui-table-cell></uui-table-cell>
        <uui-table-cell></uui-table-cell>
        <uui-table-cell></uui-table-cell>
        <uui-table-cell></uui-table-cell>
        <uui-table-cell></uui-table-cell>
        <uui-table-cell></uui-table-cell>
        <uui-table-cell class="actions">
          <uui-button
            compact
            look="outline"
            color="positive"
            label=${`Add all the fixes on ${row.pageName}`}
            ?disabled=${remaining === 0}
            @click=${() => this.#addAll(pageRows)}
          >${remaining === 0 ? "All added" : `Add all ${remaining}`}</uui-button>
        </uui-table-cell>
      </uui-table-row>
    `;
  }

  #renderRow(row: IssueRow) {
    const { issue } = row;

    return html`
      <uui-table-row>
        ${this.showPage ? html`<uui-table-cell><a href=${row.editPath}>${row.pageName}</a></uui-table-cell>` : nothing}
        <uui-table-cell class="field">${issue.propertyAlias}</uui-table-cell>
        <uui-table-cell><span class="pill pill--${slug(issue.issueType)}">${issue.issueType}</span></uui-table-cell>
        <uui-table-cell><span class="pill pill--source-${slug(issue.source)}">${issue.source}</span></uui-table-cell>
        <uui-table-cell>${issue.originalText ? html`<span class="flagged">${issue.originalText}</span>` : nothing}</uui-table-cell>
        <uui-table-cell>${this.#renderSuggestion(row)}</uui-table-cell>
        <uui-table-cell class="message">${issue.message}</uui-table-cell>
        ${this.canIgnore || this.showFixes ? this.#renderActions(row) : nothing}
      </uui-table-row>
    `;
  }

  #renderActionsHead() {
    const remaining = this.showFixes ? this.#notYetAdded(this.rows).length : 0;

    return html`
      <uui-table-head-cell class="actions">
        ${this.showFixes && this.#fixableByPage.size > 0
          ? html`<uui-button
              compact
              look="outline"
              color="positive"
              label="Add all the fixes in this report"
              ?disabled=${remaining === 0}
              @click=${() => this.#addAll(this.rows)}
            >${remaining === 0 ? "All added" : `Add all ${remaining}`}</uui-button>`
          : nothing}
      </uui-table-head-cell>
    `;
  }

  override render() {
    if (this.rows.length === 0) {
      return html`<p class="empty">No issues to show.</p>`;
    }

    const pages = pageCount(this.rows.length, this.pageSize);
    const current = Math.min(this._page, pages);
    const first = (current - 1) * this.pageSize + 1;
    const last = Math.min(current * this.pageSize, this.rows.length);
    const shown = pageSlice(this.rows, current, this.pageSize);

    return html`
      <uui-table aria-label="Spelling and grammar issues">
        <uui-table-head>
          ${this.showPage ? html`<uui-table-head-cell>Page</uui-table-head-cell>` : nothing}
          <uui-table-head-cell>Field</uui-table-head-cell>
          <uui-table-head-cell>Type</uui-table-head-cell>
          <uui-table-head-cell>Source</uui-table-head-cell>
          <uui-table-head-cell>Flagged</uui-table-head-cell>
          <uui-table-head-cell>Suggestion</uui-table-head-cell>
          <uui-table-head-cell>Message</uui-table-head-cell>
          ${this.canIgnore || this.showFixes ? this.#renderActionsHead() : nothing}
        </uui-table-head>
        ${repeat(
          shown,
          (row) => row.id,
          (row, index) => html`
            ${this.showPage && (index === 0 || shown[index - 1].pageId !== row.pageId) ? this.#renderPageGroupRow(row) : nothing}
            ${this.#renderRow(row)}
          `,
        )}
      </uui-table>
      ${pages > 1
        ? html`
            <div class="pagination">
              <span class="muted">Showing ${first}-${last} of ${this.rows.length} issues</span>
              <uui-pagination .total=${pages} .current=${current} @change=${this.#onPageChange}></uui-pagination>
            </div>
          `
        : nothing}
    `;
  }

  static override styles = [
    wordsmithStyles,
    css`
      :host {
        display: block;
      }

      uui-table-cell,
      uui-table-head-cell {
        vertical-align: top;
      }

      .field {
        overflow-wrap: anywhere;
        color: var(--uui-color-text-alt, #53606c);
      }

      .message {
        white-space: normal;
        min-width: 220px;
      }

      .flagged,
      .suggested {
        font-family: Consolas, monospace;
        overflow-wrap: anywhere;
      }

      .flagged {
        color: var(--wordsmith-flagged);
        text-decoration: line-through;
        text-decoration-color: #a61b1b88;
      }

      .suggested {
        color: var(--wordsmith-suggested);
        font-weight: 700;
      }

      .muted {
        color: var(--uui-color-text-alt, #53606c);
      }

      /* A fixed width, so the buttons stay on one line however long the other columns' text is. */
      .actions {
        flex: 0 0 200px;
        flex-wrap: nowrap;
        gap: var(--uui-size-space-2, 6px);
        white-space: nowrap;
      }

      .page-group {
        background: var(--uui-color-surface-alt, #f3f5f7);
      }

      uui-select {
        min-width: 140px;
      }

      .empty {
        margin: 0;
        padding: var(--uui-size-space-5, 16px);
        color: var(--uui-color-text-alt, #53606c);
      }

      .pagination {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: var(--uui-size-space-3, 8px);
        padding: var(--uui-size-space-4, 12px) var(--uui-size-space-5, 16px);
      }
    `,
  ];
}

export default WordsmithIssuesTableElement;

declare global {
  interface HTMLElementTagNameMap {
    "wordsmith-issues-table": WordsmithIssuesTableElement;
  }
}
