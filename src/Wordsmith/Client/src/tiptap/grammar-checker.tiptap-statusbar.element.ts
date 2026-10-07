import {
  css,
  customElement,
  html,
  nothing,
  property,
  state,
} from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import type { Editor } from "@umbraco-cms/backoffice/tiptap";
import { applySelectedSuggestion, ensureGrammarStorage, getSelectedIssue } from "./grammar-checker.shared.js";
import { runGrammarCheck } from "./grammar-checker.tiptap-runner.js";
import { addIgnoredWord, getIgnoredWords } from "../services/ignored-words.client.js";
import { isIgnorableIssue } from "../services/scan-result.utils.js";

@customElement("grammar-checker-tiptap-statusbar")
export class GrammarCheckerTiptapStatusbarElement extends UmbLitElement {
  @property({ attribute: false })
  public editor?: Editor;

  @state()
  private _status = "idle";

  @state()
  private _issueCount = 0;

  @state()
  private _warning?: string;

  @state()
  private _error?: string;

  @state()
  private _selectedMessage?: string;

  @state()
  private _selectedSuggestion?: string;

  @state()
  private _selectedSource?: string;

  @state()
  private _selectedIgnorableWord?: string;

  @state()
  private _canManageIgnoredWords = false;

  connectedCallback() {
    super.connectedCallback();
    this.editor?.on("transaction", this.#onEditorStateChanged);
    this.editor?.on("selectionUpdate", this.#onEditorStateChanged);
    this.#syncFromEditor();

    // Non-fatal: without this the "Ignore word" button just stays hidden.
    getIgnoredWords()
      .then((ignored) => (this._canManageIgnoredWords = ignored.canManage))
      .catch(() => undefined);
  }

  disconnectedCallback() {
    this.editor?.off("transaction", this.#onEditorStateChanged);
    this.editor?.off("selectionUpdate", this.#onEditorStateChanged);
    super.disconnectedCallback();
  }

  #onEditorStateChanged = () => {
    this.#syncFromEditor();
  };

  #onApplySuggestion = async () => {
    if (!this.editor) {
      return;
    }

    const applied = applySelectedSuggestion(this.editor);
    if (!applied) {
      return;
    }

    await runGrammarCheck(this.editor);
  };

  #onIgnoreWord = async () => {
    if (!this.editor || !this._selectedIgnorableWord) {
      return;
    }

    try {
      await addIgnoredWord(this._selectedIgnorableWord);
    } catch (error) {
      this._warning = error instanceof Error ? error.message : "The word could not be ignored.";
      return;
    }

    await runGrammarCheck(this.editor);
  };

  #syncFromEditor() {
    if (!this.editor) {
      this._status = "idle";
      this._issueCount = 0;
      this._warning = undefined;
      this._error = undefined;
      this._selectedMessage = undefined;
      this._selectedSuggestion = undefined;
      this._selectedSource = undefined;
      this._selectedIgnorableWord = undefined;
      return;
    }

    const storage = ensureGrammarStorage(this.editor);
    const selectedIssue = getSelectedIssue(this.editor);

    this._status = storage.status;
    this._issueCount = storage.issues.length;
    this._warning = storage.warnings[0];
    this._error = storage.error;
    this._selectedMessage = selectedIssue?.message;
    this._selectedSuggestion = selectedIssue?.suggestions[0];
    this._selectedSource = selectedIssue?.source;
    this._selectedIgnorableWord = selectedIssue && isIgnorableIssue(selectedIssue) ? selectedIssue.originalText : undefined;
  }

  render() {
    if (this._status === "idle") {
      return html`<span class="muted">Run a grammar check for this field.</span>`;
    }

    if (this._status === "checking") {
      return html`<span class="muted">Checking grammar for this field...</span>`;
    }

    if (this._status === "error") {
      return html`<span class="error">${this._error ?? "The grammar check failed."}</span>`;
    }

    const summary = this._issueCount === 0
      ? "No issues found in this field."
      : `${this._issueCount} issue${this._issueCount === 1 ? "" : "s"} found.`;

    const detail = this._issueCount === 0
      ? undefined
      : this._selectedMessage ?? "Select a highlighted issue to review its details.";

    return html`
      <div class="statusbar-layout">
        <span class="count">${summary}</span>
        ${this._selectedSource ? html`<span class="source source--${this._selectedSource.toLowerCase().replace(".", "-")}">${this._selectedSource}</span>` : nothing}
        ${detail ? html`<span>${detail}</span>` : nothing}
        ${this._selectedSuggestion
          ? html`
              <span class="suggestion">Suggestion: ${this._selectedSuggestion}</span>
              <uui-button compact label="Apply suggestion" look="secondary" @click=${this.#onApplySuggestion}>Apply suggestion</uui-button>
            `
          : nothing}
        ${this._canManageIgnoredWords && this._selectedIgnorableWord
          ? html`<uui-button compact label="Ignore word" look="outline" @click=${this.#onIgnoreWord}>Ignore word</uui-button>`
          : nothing}
        ${this._warning ? html`<span class="muted">${this._warning}</span>` : nothing}
      </div>
    `;
  }

  static styles = css`
    :host {
      display: flex;
      align-items: center;
      min-height: 28px;
    }

    .statusbar-layout {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 12px;
      align-items: center;
    }

    .count {
      font-weight: 700;
    }

    .muted {
      color: var(--uui-color-text-alt);
    }

    .suggestion {
      color: #1b6a44;
    }

    .error {
      color: #a61b1b;
      font-weight: 600;
    }

    .source {
      border-radius: 999px;
      padding: 2px 8px;
      font-weight: 600;
    }

    .source--hunspell {
      background: color-mix(in srgb, #d44f4f 16%, transparent);
      color: #8a2626;
    }

    .source--umbraco-ai {
      background: color-mix(in srgb, #4a7fe7 16%, transparent);
      color: #224d8f;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "grammar-checker-tiptap-statusbar": GrammarCheckerTiptapStatusbarElement;
  }
}

export default GrammarCheckerTiptapStatusbarElement;
