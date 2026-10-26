import { html as o, nothing as l, css as C, property as k, state as i, customElement as I } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement as W } from "@umbraco-cms/backoffice/lit-element";
import { f as $, e as x, h as M } from "./grammar-checker.shared-BdkHj-7_.js";
import { r as b } from "./grammar-checker.tiptap-runner-CaBK_ky3.js";
import { g as E, a as T } from "./ignored-words.client-BLRJJaxB.js";
import { i as G } from "./scan-result.utils-COXQOHlq.js";
var A = Object.defineProperty, O = Object.getOwnPropertyDescriptor, w = (e) => {
  throw TypeError(e);
}, a = (e, t, r, u) => {
  for (var n = u > 1 ? void 0 : u ? O(t, r) : t, g = e.length - 1, _; g >= 0; g--)
    (_ = e[g]) && (n = (u ? _(t, r, n) : _(n)) || n);
  return u && n && A(t, r, n), n;
}, S = (e, t, r) => t.has(e) || w("Cannot " + r), c = (e, t, r) => (S(e, t, "read from private field"), r ? r.call(e) : t.get(e)), h = (e, t, r) => t.has(e) ? w("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, r), y = (e, t, r) => (S(e, t, "access private method"), r), d, m, f, p, v;
let s = class extends W {
  constructor() {
    super(...arguments), h(this, p), this._status = "idle", this._issueCount = 0, this._canManageIgnoredWords = !1, h(this, d, () => {
      y(this, p, v).call(this);
    }), h(this, m, async () => {
      !this.editor || !$(this.editor) || await b(this.editor);
    }), h(this, f, async () => {
      if (!(!this.editor || !this._selectedIgnorableWord)) {
        try {
          await T(this._selectedIgnorableWord);
        } catch (e) {
          this._warning = e instanceof Error ? e.message : "The word could not be ignored.";
          return;
        }
        await b(this.editor);
      }
    });
  }
  connectedCallback() {
    super.connectedCallback(), this.editor?.on("transaction", c(this, d)), this.editor?.on("selectionUpdate", c(this, d)), y(this, p, v).call(this), E().then((e) => this._canManageIgnoredWords = e.canManage).catch(() => {
    });
  }
  disconnectedCallback() {
    this.editor?.off("transaction", c(this, d)), this.editor?.off("selectionUpdate", c(this, d)), super.disconnectedCallback();
  }
  render() {
    if (this._status === "idle")
      return o`<span class="muted">Run a grammar check for this field.</span>`;
    if (this._status === "checking")
      return o`<span class="muted">Checking grammar for this field...</span>`;
    if (this._status === "error")
      return o`<span class="error">${this._error ?? "The grammar check failed."}</span>`;
    const e = this._issueCount === 0 ? "No issues found in this field." : `${this._issueCount} issue${this._issueCount === 1 ? "" : "s"} found.`, t = this._issueCount === 0 ? void 0 : this._selectedMessage ?? "Select a highlighted issue to review its details.";
    return o`
      <div class="statusbar-layout">
        <span class="count">${e}</span>
        ${this._selectedSource ? o`<span class="source source--${this._selectedSource.toLowerCase().replace(".", "-")}">${this._selectedSource}</span>` : l}
        ${t ? o`<span>${t}</span>` : l}
        ${this._selectedSuggestion ? o`
              <span class="suggestion">Suggestion: ${this._selectedSuggestion}</span>
              <uui-button compact label="Apply suggestion" look="secondary" @click=${c(this, m)}>Apply suggestion</uui-button>
            ` : l}
        ${this._canManageIgnoredWords && this._selectedIgnorableWord ? o`<uui-button compact label="Ignore word" look="outline" @click=${c(this, f)}>Ignore word</uui-button>` : l}
        ${this._warning ? o`<span class="muted">${this._warning}</span>` : l}
      </div>
    `;
  }
};
d = /* @__PURE__ */ new WeakMap();
m = /* @__PURE__ */ new WeakMap();
f = /* @__PURE__ */ new WeakMap();
p = /* @__PURE__ */ new WeakSet();
v = function() {
  if (!this.editor) {
    this._status = "idle", this._issueCount = 0, this._warning = void 0, this._error = void 0, this._selectedMessage = void 0, this._selectedSuggestion = void 0, this._selectedSource = void 0, this._selectedIgnorableWord = void 0;
    return;
  }
  const e = x(this.editor), t = M(this.editor);
  this._status = e.status, this._issueCount = e.issues.length, this._warning = e.warnings[0], this._error = e.error, this._selectedMessage = t?.message, this._selectedSuggestion = t?.suggestions[0], this._selectedSource = t?.source, this._selectedIgnorableWord = t && G(t) ? t.originalText : void 0;
};
s.styles = C`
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
a([
  k({ attribute: !1 })
], s.prototype, "editor", 2);
a([
  i()
], s.prototype, "_status", 2);
a([
  i()
], s.prototype, "_issueCount", 2);
a([
  i()
], s.prototype, "_warning", 2);
a([
  i()
], s.prototype, "_error", 2);
a([
  i()
], s.prototype, "_selectedMessage", 2);
a([
  i()
], s.prototype, "_selectedSuggestion", 2);
a([
  i()
], s.prototype, "_selectedSource", 2);
a([
  i()
], s.prototype, "_selectedIgnorableWord", 2);
a([
  i()
], s.prototype, "_canManageIgnoredWords", 2);
s = a([
  I("grammar-checker-tiptap-statusbar")
], s);
const N = s;
export {
  s as GrammarCheckerTiptapStatusbarElement,
  N as default
};
//# sourceMappingURL=grammar-checker.tiptap-statusbar.element-BD0slunv.js.map
