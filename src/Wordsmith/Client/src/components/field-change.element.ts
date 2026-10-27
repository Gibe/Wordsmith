import { LitElement, css, customElement, html, nothing, property } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin } from "@umbraco-cms/backoffice/element-api";
import { describePropertyPath, type FieldChange } from "../services/fix-locator.js";
import { afterParts, beforeParts, diffWords, trimContext, type DiffPart } from "../services/text-diff.js";
import { wordsmithStyles } from "./wordsmith-styles.js";

/**
 * What a set of fixes changes in one field, as a Before line and an After line. Removed words are red and
 * struck through, added words green, and long text is cut down to the words around each change.
 */
@customElement("wordsmith-field-change")
export class WordsmithFieldChangeElement extends UmbElementMixin(LitElement) {
  @property({ attribute: false })
  public change?: FieldChange;

  /** Show a button that asks for this change to be left out. Emits `remove`. */
  @property({ type: Boolean })
  public removable = false;

  @property({ type: Boolean })
  public disabled = false;

  #renderPart(part: DiffPart) {
    return part.type === "del" ? html`<del>${part.text}</del>` : part.type === "ins" ? html`<ins>${part.text}</ins>` : part.text;
  }

  override render() {
    if (!this.change) {
      return nothing;
    }

    const parts = trimContext(diffWords(this.change.before, this.change.after), 8);

    return html`
      <div class="header">
        <span class="field">${describePropertyPath(this.change.propertyPath)}</span>
        ${this.removable
          ? html`<uui-button
              compact
              look="default"
              label=${`Leave out the change to ${describePropertyPath(this.change.propertyPath)}`}
              title="Leave this change out of this apply"
              ?disabled=${this.disabled}
              @click=${() => this.dispatchEvent(new CustomEvent("remove"))}
            ><uui-icon name="icon-wrong"></uui-icon></uui-button>`
          : nothing}
      </div>
      <div class="pair">
        <div>
          <span class="label">Before</span>
          <p class="diff">${beforeParts(parts).map((part) => this.#renderPart(part))}</p>
        </div>
        <div>
          <span class="label">After</span>
          <p class="diff">${afterParts(parts).map((part) => this.#renderPart(part))}</p>
        </div>
      </div>
    `;
  }

  static override styles = [
    wordsmithStyles,
    css`
      :host {
        display: block;
      }

      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--uui-size-space-3, 8px);
        margin-bottom: var(--uui-size-space-2, 6px);
      }

      .field {
        font-size: 12px;
        text-transform: uppercase;
        color: var(--uui-color-text-alt, #53606c);
      }

      .pair {
        display: grid;
        gap: var(--uui-size-space-3, 8px);
      }

      .label {
        display: block;
        font-size: 12px;
        font-weight: 700;
        color: var(--uui-color-text-alt, #53606c);
      }

      .diff {
        margin: 2px 0 0;
        padding: var(--uui-size-space-3, 8px) var(--uui-size-space-4, 12px);
        border-radius: var(--uui-border-radius, 3px);
        background: var(--uui-color-surface-alt, #f3f5f7);
        line-height: 1.6;
        overflow-wrap: anywhere;
      }

      del {
        background: var(--wordsmith-spelling-bg);
        color: var(--wordsmith-flagged);
        text-decoration: line-through;
        border-radius: 2px;
      }

      ins {
        background: var(--wordsmith-style-bg);
        color: var(--wordsmith-suggested);
        font-weight: 700;
        text-decoration: none;
        border-radius: 2px;
      }
    `,
  ];
}

export default WordsmithFieldChangeElement;

declare global {
  interface HTMLElementTagNameMap {
    "wordsmith-field-change": WordsmithFieldChangeElement;
  }
}
