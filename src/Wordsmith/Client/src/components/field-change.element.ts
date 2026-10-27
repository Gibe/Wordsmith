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

  #renderPart(part: DiffPart) {
    return part.type === "del" ? html`<del>${part.text}</del>` : part.type === "ins" ? html`<ins>${part.text}</ins>` : part.text;
  }

  override render() {
    if (!this.change) {
      return nothing;
    }

    const parts = trimContext(diffWords(this.change.before, this.change.after), 8);

    return html`
      <div class="field">${describePropertyPath(this.change.propertyPath)}</div>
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

      .field {
        font-size: 12px;
        text-transform: uppercase;
        color: var(--uui-color-text-alt, #53606c);
        margin-bottom: var(--uui-size-space-2, 6px);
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
