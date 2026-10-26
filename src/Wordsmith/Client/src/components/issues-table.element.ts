import {
  LitElement,
  css,
  customElement,
  html,
  nothing,
  property,
  state,
} from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin } from "@umbraco-cms/backoffice/element-api";
import { pageCount, pageSlice, type IssueRow } from "../services/issue-rows.js";
import { isIgnorableIssue } from "../services/scan-result.utils.js";
import { wordsmithStyles } from "./wordsmith-styles.js";

/** "Umbraco.AI" -> "umbraco-ai": a value that is safe to use as part of a CSS class name. */
function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

/**
 * The results of a scan as an Umbraco-style table, one issue per row, with paging for large reports.
 * Used for the whole-site results (with a Page column) and for a single page on the node's Grammar tab
 * (without). Emits `ignore-word` (detail: the flagged word) when an admin clicks "Ignore word"; the
 * parent owns saving the word and removing the rows.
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

  @property({ type: Number, attribute: "page-size" })
  public pageSize = 25;

  @state()
  private _page = 1;

  protected override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has("rows") || changed.has("pageSize")) {
      // Rows change when a word is ignored or a new report is opened: stay on the same page where
      // there is one, rather than jumping back to the start or stranding the reader past the end.
      this._page = Math.min(this._page, pageCount(this.rows.length, this.pageSize));
    }
  }

  #onPageChange = (event: Event) => {
    this._page = (event.target as HTMLElement & { current: number }).current;
  };

  #onIgnore(word: string) {
    this.dispatchEvent(new CustomEvent<string>("ignore-word", { detail: word, bubbles: true, composed: true }));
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
        <uui-table-cell>${issue.suggestions[0] ? html`<span class="suggested">${issue.suggestions[0]}</span>` : html`<span class="muted">-</span>`}</uui-table-cell>
        <uui-table-cell class="message">${issue.message}</uui-table-cell>
        ${this.canIgnore
          ? html`<uui-table-cell>
              ${isIgnorableIssue(issue)
                ? html`<uui-button
                    compact
                    look="outline"
                    label=${`Ignore the word ${issue.originalText} everywhere`}
                    @click=${() => this.#onIgnore(issue.originalText)}
                  >Ignore word</uui-button>`
                : nothing}
            </uui-table-cell>`
          : nothing}
      </uui-table-row>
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
          ${this.canIgnore ? html`<uui-table-head-cell></uui-table-head-cell>` : nothing}
        </uui-table-head>
        ${pageSlice(this.rows, current, this.pageSize).map((row) => this.#renderRow(row))}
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
