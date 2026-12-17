import { LitElement as E, html as a, nothing as c, css as S, state as l, customElement as $ } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as k } from "@umbraco-cms/backoffice/element-api";
import { g as I } from "./grammar-checker.client-BgEHqsnl.js";
import { a as A, g as C, r as G } from "./ignored-words.client-BLRJJaxB.js";
import { w as L } from "./wordsmith-styles-DOm0LlAo.js";
var P = Object.defineProperty, D = Object.getOwnPropertyDescriptor, f = (r) => {
  throw TypeError(r);
}, n = (r, e, o, g) => {
  for (var i = g > 1 ? void 0 : g ? D(e, o) : e, p = r.length - 1, h; p >= 0; p--)
    (h = r[p]) && (i = (g ? h(e, o, i) : h(i)) || i);
  return g && i && P(e, o, i), i;
}, b = (r, e, o) => e.has(r) || f("Cannot " + o), _ = (r, e, o) => (b(r, e, "read from private field"), o ? o.call(r) : e.get(r)), v = (r, e, o) => e.has(r) ? f("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(r) : e.set(r, o), d = (r, e, o) => (b(r, e, "access private method"), o), s, w, W, m, u, y, x;
let t = class extends k(E) {
  constructor() {
    super(...arguments), v(this, s), this._ignoredWords = { words: [], canManage: !1 }, this._ignoredWordInput = "", this._ignoredWordsLoaded = !1, v(this, u, () => {
      const r = this._ignoredWordInput.trim();
      if (r)
        return d(this, s, m).call(this, () => A(r), () => {
          this._ignoredWordInput = "";
        });
    });
  }
  connectedCallback() {
    super.connectedCallback(), d(this, s, w).call(this), d(this, s, W).call(this);
  }
  render() {
    return a`
      ${d(this, s, y).call(this)}
      ${d(this, s, x).call(this)}
    `;
  }
};
s = /* @__PURE__ */ new WeakSet();
w = async function() {
  this._grammarStatusError = void 0;
  try {
    this._grammarStatus = await I();
  } catch (r) {
    this._grammarStatusError = r instanceof Error ? r.message : "The grammar provider status could not be loaded.";
  }
};
W = async function() {
  try {
    this._ignoredWords = await C();
  } catch (r) {
    this._ignoredWordsError = r instanceof Error ? r.message : "The ignored words could not be loaded.";
  } finally {
    this._ignoredWordsLoaded = !0;
  }
};
m = async function(r, e) {
  this._ignoredWordsError = void 0;
  try {
    this._ignoredWords = await r(), e?.();
  } catch (o) {
    this._ignoredWordsError = o instanceof Error ? o.message : "The ignore list could not be updated.";
  }
};
u = /* @__PURE__ */ new WeakMap();
y = function() {
  return a`
      <uui-box headline="Grammar provider">
        <div slot="header">Spelling always runs locally; grammar and style checking is powered by Umbraco.AI</div>
        ${this._grammarStatusError ? a`<p class="status-message">Grammar provider status is unavailable right now (${this._grammarStatusError}). Spelling checks still work.</p>` : this._grammarStatus ? this._grammarStatus.configured ? a`<p class="status-ok">Grammar checking: <strong>enabled</strong> via ${this._grammarStatus.provider}.</p>` : a`
                  <p class="status-warning">
                    Grammar checking: <strong>not configured</strong> - spelling-only checks are active.
                  </p>
                  <p>
                    An admin can enable it in the <strong>AI</strong> section: create a Connection (an API key for
                    your AI provider of choice), then a Profile aliased <code>wordsmith-grammar-check</code>.
                  </p>
                ` : a`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading grammar provider status...</span></p>`}
      </uui-box>
    `;
};
x = function() {
  const { words: r, canManage: e } = this._ignoredWords;
  return a`
      <uui-box headline="Ignored words">
        <div slot="header">Words the spell checker never flags - brand names, people, products, jargon</div>
        ${this._ignoredWordsError ? a`<p class="error-message">${this._ignoredWordsError}</p>` : c}
        ${e ? a`
              <div class="ignored-word-form">
                <uui-input
                  label="Word to ignore"
                  placeholder="Add a word..."
                  .value=${this._ignoredWordInput}
                  @input=${(o) => this._ignoredWordInput = o.target.value}
                  @keydown=${(o) => o.key === "Enter" && _(this, u).call(this)}
                ></uui-input>
                <uui-button label="Add word" look="secondary" ?disabled=${!this._ignoredWordInput.trim()} @click=${_(this, u)}>
                  Add
                </uui-button>
              </div>
            ` : this._ignoredWordsLoaded ? a`<p class="status-message">Only administrators can change the ignore list.</p>` : c}
        ${r.length === 0 ? this._ignoredWordsLoaded ? a`<p class="status-message">No words are being ignored.</p>` : c : a`
              <ul class="ignored-word-list">
                ${r.map(
    (o) => a`
                    <li>
                      <span>${o}</span>
                      ${e ? a`<button
                            type="button"
                            class="ignored-word-remove"
                            title=${`Stop ignoring "${o}"`}
                            aria-label=${`Stop ignoring ${o}`}
                            @click=${() => d(this, s, m).call(this, () => G(o))}
                          ><uui-icon name="icon-wrong"></uui-icon></button>` : c}
                    </li>
                  `
  )}
              </ul>
            `}
      </uui-box>
    `;
};
t.styles = [
  L,
  S`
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
    `
];
n([
  l()
], t.prototype, "_grammarStatus", 2);
n([
  l()
], t.prototype, "_grammarStatusError", 2);
n([
  l()
], t.prototype, "_ignoredWords", 2);
n([
  l()
], t.prototype, "_ignoredWordInput", 2);
n([
  l()
], t.prototype, "_ignoredWordsError", 2);
n([
  l()
], t.prototype, "_ignoredWordsLoaded", 2);
t = n([
  $("wordsmith-settings-dashboard")
], t);
const N = t;
export {
  t as WordsmithSettingsDashboardElement,
  N as default
};
//# sourceMappingURL=settings-dashboard.element-PWBtOLf8.js.map
