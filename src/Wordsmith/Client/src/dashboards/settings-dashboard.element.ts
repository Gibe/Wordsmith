import {
  LitElement,
  css,
  customElement,
  html,
  nothing,
  state,
} from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin } from "@umbraco-cms/backoffice/element-api";
import type { GrammarStatus, IgnoredWords } from "../services/grammar-checker.types.js";
import { getGrammarStatus } from "../services/grammar-checker.client.js";
import { addIgnoredWord, getIgnoredWords, removeIgnoredWord } from "../services/ignored-words.client.js";
import { wordsmithStyles } from "../components/wordsmith-styles.js";

/**
 * The "Settings" tab of the Wordsmith section: whether grammar checking is set up, and the site-wide
 * list of words the spell checker should never flag.
 */
@customElement("wordsmith-settings-dashboard")
export class WordsmithSettingsDashboardElement extends UmbElementMixin(LitElement) {
  @state()
  private _grammarStatus?: GrammarStatus;

  @state()
  private _grammarStatusError?: string;

  @state()
  private _ignoredWords: IgnoredWords = { words: [], canManage: false };

  @state()
  private _ignoredWordInput = "";

  @state()
  private _ignoredWordsError?: string;

  @state()
  private _ignoredWordsLoaded = false;

  override connectedCallback(): void {
    super.connectedCallback();
    void this.#loadGrammarStatus();
    void this.#loadIgnoredWords();
  }

  async #loadGrammarStatus() {
    this._grammarStatusError = undefined;

    try {
      this._grammarStatus = await getGrammarStatus();
    } catch (error) {
      // Non-fatal: scans still work with spelling-only checks even if this status can't be read.
      this._grammarStatusError = error instanceof Error ? error.message : "The grammar provider status could not be loaded.";
    }
  }

  async #loadIgnoredWords() {
    try {
      this._ignoredWords = await getIgnoredWords();
    } catch (error) {
      this._ignoredWordsError = error instanceof Error ? error.message : "The ignored words could not be loaded.";
    } finally {
      this._ignoredWordsLoaded = true;
    }
  }

  async #changeIgnoredWords(change: () => Promise<IgnoredWords>, onSuccess?: () => void) {
    this._ignoredWordsError = undefined;

    try {
      this._ignoredWords = await change();
      onSuccess?.();
    } catch (error) {
      this._ignoredWordsError = error instanceof Error ? error.message : "The ignore list could not be updated.";
    }
  }

  #onClickAddIgnoredWord = () => {
    const word = this._ignoredWordInput.trim();
    if (!word) {
      return;
    }

    return this.#changeIgnoredWords(
      () => addIgnoredWord(word),
      () => {
        this._ignoredWordInput = "";
      },
    );
  };

  #renderGrammarStatus() {
    return html`
      <uui-box headline="Grammar provider">
        <div slot="header">Spelling always runs locally; grammar and style checking is powered by Umbraco.AI</div>
        ${this._grammarStatusError
          ? html`<p class="status-message">Grammar provider status is unavailable right now (${this._grammarStatusError}). Spelling checks still work.</p>`
          : this._grammarStatus
            ? this._grammarStatus.configured
              ? html`<p class="status-ok">Grammar checking: <strong>enabled</strong> via ${this._grammarStatus.provider}.</p>`
              : html`
                  <p class="status-warning">
                    Grammar checking: <strong>not configured</strong> - spelling-only checks are active.
                  </p>
                  <p>
                    An admin can enable it in the <strong>AI</strong> section: create a Connection (an API key for
                    your AI provider of choice), then a Profile aliased <code>wordsmith-grammar-check</code>.
                  </p>
                `
            : html`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading grammar provider status...</span></p>`}
      </uui-box>
    `;
  }

  #renderIgnoredWords() {
    const { words, canManage } = this._ignoredWords;

    return html`
      <uui-box headline="Ignored words">
        <div slot="header">Words the spell checker never flags - brand names, people, products, jargon</div>
        ${this._ignoredWordsError ? html`<p class="error-message">${this._ignoredWordsError}</p>` : nothing}
        ${canManage
          ? html`
              <div class="ignored-word-form">
                <uui-input
                  label="Word to ignore"
                  placeholder="Add a word..."
                  .value=${this._ignoredWordInput}
                  @input=${(event: Event) => (this._ignoredWordInput = (event.target as HTMLInputElement).value)}
                  @keydown=${(event: KeyboardEvent) => event.key === "Enter" && this.#onClickAddIgnoredWord()}
                ></uui-input>
                <uui-button label="Add word" look="secondary" ?disabled=${!this._ignoredWordInput.trim()} @click=${this.#onClickAddIgnoredWord}>
                  Add
                </uui-button>
              </div>
            `
          : this._ignoredWordsLoaded
            ? html`<p class="status-message">Only administrators can change the ignore list.</p>`
            : nothing}
        ${words.length === 0
          ? this._ignoredWordsLoaded
            ? html`<p class="status-message">No words are being ignored.</p>`
            : nothing
          : html`
              <ul class="ignored-word-list">
                ${words.map(
                  (word) => html`
                    <li>
                      <span>${word}</span>
                      ${canManage
                        ? html`<button
                            type="button"
                            class="ignored-word-remove"
                            title=${`Stop ignoring "${word}"`}
                            aria-label=${`Stop ignoring ${word}`}
                            @click=${() => this.#changeIgnoredWords(() => removeIgnoredWord(word))}
                          ><uui-icon name="icon-wrong"></uui-icon></button>`
                        : nothing}
                    </li>
                  `,
                )}
              </ul>
            `}
      </uui-box>
    `;
  }

  override render() {
    return html`
      ${this.#renderGrammarStatus()}
      ${this.#renderIgnoredWords()}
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

      .ignored-word-form {
        display: flex;
        gap: 8px;
        margin-bottom: 12px;
      }

      .ignored-word-form uui-input {
        flex: 1;
      }

      .ignored-word-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .ignored-word-list li {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        border: 1px solid var(--uui-color-border, #d6dde5);
        border-radius: 999px;
        background: var(--uui-color-surface-alt, #f3f5f7);
        padding: 4px 6px 4px 14px;
      }

      .ignored-word-remove {
        display: inline-grid;
        place-items: center;
        width: 20px;
        height: 20px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: var(--uui-color-text-alt, #53606c);
        cursor: pointer;
        font-size: 11px;
      }

      .ignored-word-remove:hover,
      .ignored-word-remove:focus-visible {
        background: var(--uui-color-border, #d6dde5);
        color: var(--wordsmith-flagged);
      }
    `,
  ];
}

export default WordsmithSettingsDashboardElement;
