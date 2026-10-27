import { LitElement, css, customElement, html, nothing, property } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin } from "@umbraco-cms/backoffice/element-api";
import { wordsmithStyles } from "./wordsmith-styles.js";

/**
 * The bar that stays at the bottom of the page while fixes are being added: how many have been added, and
 * buttons to clear them or go on to review and apply them. It shows nothing until there is something added.
 * Emits `clear` and `apply`.
 */
@customElement("wordsmith-fix-bar")
export class WordsmithFixBarElement extends UmbElementMixin(LitElement) {
  /** How many fixes have been added. */
  @property({ type: Number })
  public count = 0;

  /** How many issues could have a fix added. */
  @property({ type: Number })
  public total = 0;

  /** How many pages the added fixes are on. Left out of the text when not given (a single page). */
  @property({ type: Number })
  public pages?: number;

  @property({ type: String, attribute: "apply-label" })
  public applyLabel = "Review and apply";

  override render() {
    if (this.count === 0) {
      return nothing;
    }

    return html`
      <div class="bar" role="region" aria-label="Fixes to apply">
        <span>
          <strong>${this.count} of ${this.total}</strong> fix${this.total === 1 ? "" : "es"} added
          ${this.pages !== undefined ? html`<span class="muted">across ${this.pages} page${this.pages === 1 ? "" : "s"}</span>` : nothing}
        </span>
        <span class="actions">
          <uui-button label="Clear all added fixes" look="outline" @click=${() => this.dispatchEvent(new CustomEvent("clear"))}>Clear</uui-button>
          <uui-button
            label=${this.applyLabel}
            look="primary"
            color="positive"
            @click=${() => this.dispatchEvent(new CustomEvent("apply"))}
          >${this.applyLabel}</uui-button>
        </span>
      </div>
    `;
  }

  static override styles = [
    wordsmithStyles,
    css`
      /* Stays in view at the bottom of the scrolling page while fixes are being added. */
      :host {
        display: block;
        position: sticky;
        bottom: 0;
        z-index: 10;
        margin-top: var(--uui-size-layout-1);
      }

      .bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: var(--uui-size-space-4, 12px);
        padding: var(--uui-size-space-4, 12px) var(--uui-size-space-5, 16px);
        border: 1px solid var(--uui-color-border, #d6dde5);
        border-radius: var(--uui-border-radius, 3px);
        background: var(--uui-color-surface, #fff);
        box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.12);
      }

      .muted {
        margin-left: var(--uui-size-space-2, 6px);
        color: var(--uui-color-text-alt, #53606c);
      }
    `,
  ];
}

export default WordsmithFixBarElement;

declare global {
  interface HTMLElementTagNameMap {
    "wordsmith-fix-bar": WordsmithFixBarElement;
  }
}
