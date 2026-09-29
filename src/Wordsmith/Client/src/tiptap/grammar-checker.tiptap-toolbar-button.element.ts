import {
  customElement,
  html,
  property,
  state,
} from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import type { Editor } from "@umbraco-cms/backoffice/tiptap";
import type {
  ManifestTiptapToolbarExtensionButtonKind,
  UmbTiptapToolbarElementApi,
} from "@umbraco-cms/backoffice/tiptap";
import { ensureGrammarStorage } from "./grammar-checker.shared.js";

@customElement("grammar-checker-tiptap-toolbar-button")
export class GrammarCheckerTiptapToolbarButtonElement extends UmbLitElement {
  @property({ attribute: false })
  public api?: UmbTiptapToolbarElementApi;

  @property({ attribute: false })
  public editor?: Editor;

  @property({ attribute: false })
  public manifest?: ManifestTiptapToolbarExtensionButtonKind;

  @state()
  private _status = "idle";

  connectedCallback() {
    super.connectedCallback();
    this.editor?.on("transaction", this.#onEditorStateChanged);
    this.#syncFromEditor();
  }

  disconnectedCallback() {
    this.editor?.off("transaction", this.#onEditorStateChanged);
    super.disconnectedCallback();
  }

  #onEditorStateChanged = () => {
    this.#syncFromEditor();
  };

  #onClick = () => {
    this.api?.execute(this.editor);
  };

  #syncFromEditor() {
    if (!this.editor) {
      this._status = "idle";
      return;
    }

    this._status = ensureGrammarStorage(this.editor).status;
  }

  render() {
    const label = this._status === "checking"
      ? "Checking grammar"
      : this.manifest?.meta.label ?? "Check grammar";

    const icon = this._status === "checking"
      ? "icon-loading"
      : this.manifest?.meta.icon ?? "icon-search";

    return html`
      <uui-button
        compact
        look="secondary"
        label=${label}
        title=${label}
        ?disabled=${this.api?.isDisabled(this.editor) ?? true}
        @click=${this.#onClick}>
        <uui-icon name=${icon}></uui-icon>
      </uui-button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "grammar-checker-tiptap-toolbar-button": GrammarCheckerTiptapToolbarButtonElement;
  }
}

export default GrammarCheckerTiptapToolbarButtonElement;
