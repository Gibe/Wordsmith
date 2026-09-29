import { html as a, nothing as p, css as C, property as w, state as n, customElement as b } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement as k } from "@umbraco-cms/backoffice/lit-element";
import { b as x, e as $, g as E } from "./grammar-checker.shared-BedvgzZb.js";
import { r as M } from "./grammar-checker.tiptap-runner-BKDZ6dkP.js";
var G = Object.defineProperty, T = Object.getOwnPropertyDescriptor, S = (t) => {
  throw TypeError(t);
}, i = (t, e, s, l) => {
  for (var o = l > 1 ? void 0 : l ? T(e, s) : e, h = t.length - 1, g; h >= 0; h--)
    (g = t[h]) && (o = (l ? g(e, s, o) : g(o)) || o);
  return l && o && G(e, s, o), o;
}, y = (t, e, s) => e.has(t) || S("Cannot " + s), u = (t, e, s) => (y(t, e, "read from private field"), s ? s.call(t) : e.get(t)), _ = (t, e, s) => e.has(t) ? S("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), v = (t, e, s) => (y(t, e, "access private method"), s), c, m, d, f;
let r = class extends k {
  constructor() {
    super(...arguments), _(this, d), this._status = "idle", this._issueCount = 0, _(this, c, () => {
      v(this, d, f).call(this);
    }), _(this, m, async () => {
      !this.editor || !x(this.editor) || await M(this.editor);
    });
  }
  connectedCallback() {
    super.connectedCallback(), this.editor?.on("transaction", u(this, c)), this.editor?.on("selectionUpdate", u(this, c)), v(this, d, f).call(this);
  }
  disconnectedCallback() {
    this.editor?.off("transaction", u(this, c)), this.editor?.off("selectionUpdate", u(this, c)), super.disconnectedCallback();
  }
  render() {
    if (this._status === "idle")
      return a`<span class="muted">Run a grammar check for this field.</span>`;
    if (this._status === "checking")
      return a`<span class="muted">Checking grammar for this field...</span>`;
    if (this._status === "error")
      return a`<span class="error">${this._error ?? "The grammar check failed."}</span>`;
    const t = this._issueCount === 0 ? "No issues found in this field." : `${this._issueCount} issue${this._issueCount === 1 ? "" : "s"} found.`, e = this._issueCount === 0 ? void 0 : this._selectedMessage ?? "Select a highlighted issue to review its details.";
    return a`
      <div class="statusbar-layout">
        <span class="count">${t}</span>
        ${this._selectedSource ? a`<span class="source source--${this._selectedSource.toLowerCase()}">${this._selectedSource}</span>` : p}
        ${e ? a`<span>${e}</span>` : p}
        ${this._selectedSuggestion ? a`
              <span class="suggestion">Suggestion: ${this._selectedSuggestion}</span>
              <uui-button compact look="secondary" @click=${u(this, m)}>Apply suggestion</uui-button>
            ` : p}
        ${this._warning ? a`<span class="muted">${this._warning}</span>` : p}
      </div>
    `;
  }
};
c = /* @__PURE__ */ new WeakMap();
m = /* @__PURE__ */ new WeakMap();
d = /* @__PURE__ */ new WeakSet();
f = function() {
  if (!this.editor) {
    this._status = "idle", this._issueCount = 0, this._warning = void 0, this._error = void 0, this._selectedMessage = void 0, this._selectedSuggestion = void 0, this._selectedSource = void 0;
    return;
  }
  const t = $(this.editor), e = E(this.editor);
  this._status = t.status, this._issueCount = t.issues.length, this._warning = t.warnings[0], this._error = t.error, this._selectedMessage = e?.message, this._selectedSuggestion = e?.suggestions[0], this._selectedSource = e?.source;
};
r.styles = C`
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

    .source--spelling {
      background: color-mix(in srgb, #d44f4f 16%, transparent);
      color: #8a2626;
    }

    .source--grammar {
      background: color-mix(in srgb, #4a7fe7 16%, transparent);
      color: #224d8f;
    }
  `;
i([
  w({ attribute: !1 })
], r.prototype, "editor", 2);
i([
  n()
], r.prototype, "_status", 2);
i([
  n()
], r.prototype, "_issueCount", 2);
i([
  n()
], r.prototype, "_warning", 2);
i([
  n()
], r.prototype, "_error", 2);
i([
  n()
], r.prototype, "_selectedMessage", 2);
i([
  n()
], r.prototype, "_selectedSuggestion", 2);
i([
  n()
], r.prototype, "_selectedSource", 2);
r = i([
  b("grammar-checker-tiptap-statusbar")
], r);
const U = r;
export {
  r as GrammarCheckerTiptapStatusbarElement,
  U as default
};
//# sourceMappingURL=grammar-checker.tiptap-statusbar.element-Ibvki2Xi.js.map
