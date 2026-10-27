import { css, customElement, html, nothing } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement } from "@umbraco-cms/backoffice/modal";
import "../components/field-change.element.js";
import { wordsmithStyles } from "../components/wordsmith-styles.js";
import type { PreviewFixesModalData, PreviewFixesModalValue } from "./preview-fixes-modal.token.js";

/**
 * Shows what the added fixes would change on the page being edited, before they go into the editor. Nothing
 * is saved from here: confirming puts the changes into the editor, and the page's own Save and Save and
 * publish buttons keep them.
 */
@customElement("wordsmith-preview-fixes-modal")
export class WordsmithPreviewFixesModalElement extends UmbModalBaseElement<PreviewFixesModalData, PreviewFixesModalValue> {
  #confirm() {
    this.value = { confirmed: true };
    this._submitModal();
  }

  override render() {
    const changes = this.data?.changes ?? [];
    const failed = this.data?.failed ?? [];
    const fixCount = changes.reduce((sum, change) => sum + change.fixIds.length, 0);

    return html`
      <umb-body-layout headline="Apply fixes to this page">
        <div id="main">
          <p class="summary">
            ${fixCount === 0
              ? "None of these fixes can be applied automatically."
              : html`<strong>${fixCount}</strong> fix${fixCount === 1 ? "" : "es"} will change this page's text. Nothing is saved
                  yet: use <strong>Save</strong> or <strong>Save and publish</strong> on the page to keep them.`}
          </p>

          ${changes.map((change) => html`<uui-box><wordsmith-field-change .change=${change}></wordsmith-field-change></uui-box>`)}

          ${failed.length > 0
            ? html`
                <div class="cannot">
                  <strong>${failed.length === 1 ? "1 fix can't" : `${failed.length} fixes can't`} be applied here</strong>
                  <ul>${failed.map((failure) => html`<li>${failure.message}</li>`)}</ul>
                </div>
              `
            : nothing}
        </div>

        <uui-button slot="actions" label="Cancel" @click=${() => this._rejectModal()}>Cancel</uui-button>
        <uui-button
          slot="actions"
          look="primary"
          color="positive"
          label="Apply to page"
          ?disabled=${changes.length === 0}
          @click=${() => this.#confirm()}
        >Apply to page</uui-button>
      </umb-body-layout>
    `;
  }

  static override styles = [
    wordsmithStyles,
    css`
      #main {
        display: grid;
        gap: var(--uui-size-layout-1);
      }

      .summary {
        margin: 0;
      }

      .cannot {
        padding: var(--uui-size-space-4, 12px);
        border-radius: var(--uui-border-radius, 3px);
        background: #fff4d6;
      }

      .cannot ul {
        margin: var(--uui-size-space-2, 6px) 0 0;
        padding-left: 20px;
      }
    `,
  ];
}

export default WordsmithPreviewFixesModalElement;
