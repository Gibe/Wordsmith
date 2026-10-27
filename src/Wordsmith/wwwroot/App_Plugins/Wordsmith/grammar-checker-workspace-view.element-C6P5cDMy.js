import { LitElement as k, nothing as d, html as r, css as x, state as c, customElement as A } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as I } from "@umbraco-cms/backoffice/element-api";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT as C } from "@umbraco-cms/backoffice/document";
import { c as W } from "./grammar-checker.client-CbvyylW0.js";
import { g as O, a as M } from "./ignored-words.client-BLRJJaxB.js";
import { f as L } from "./issues-table.element-BI-HX6Rn.js";
import { w as T } from "./scan-result.utils-COXQOHlq.js";
import { w as K } from "./wordsmith-styles-DOm0LlAo.js";
var D = Object.defineProperty, P = Object.getOwnPropertyDescriptor, w = (s) => {
  throw TypeError(s);
}, o = (s, t, e, h) => {
  for (var l = h > 1 ? void 0 : h ? P(t, e) : t, p = s.length - 1, _; p >= 0; p--)
    (_ = s[p]) && (l = (h ? _(t, e, l) : _(l)) || l);
  return h && l && D(t, e, l), l;
}, y = (s, t, e) => t.has(s) || w("Cannot " + e), R = (s, t, e) => (y(s, t, "read from private field"), e ? e.call(s) : t.get(s)), v = (s, t, e) => t.has(s) ? w("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(s) : t.set(s, e), n = (s, t, e) => (y(s, t, "access private method"), e), a, u, g, S, m, $, f, b, E;
const N = 2, G = `wordsmith:scan-node:v${N}:`, U = 5;
let i = class extends I(k) {
  constructor() {
    super(...arguments), v(this, a), this._rows = [], this._isLoading = !1, this._elapsedSeconds = 0, this._canManageIgnoredWords = !1, v(this, g, async () => {
      if (!this._contentKey) {
        this._error = "The current page could not be identified for scanning.";
        return;
      }
      this._isLoading = !0, this._error = void 0, this._elapsedSeconds = 0;
      const s = Date.now(), t = setInterval(() => this._elapsedSeconds = Math.round((Date.now() - s) / 1e3), 1e3);
      try {
        n(this, a, u).call(this, await W(this._contentKey)), this._scannedAt = (/* @__PURE__ */ new Date()).toISOString(), n(this, a, f).call(this, this._result, this._scannedAt);
      } catch (e) {
        this._error = e instanceof Error ? e.message : "The page scan failed.";
      } finally {
        clearInterval(t), this._isLoading = !1;
      }
    });
  }
  async connectedCallback() {
    super.connectedCallback(), O().then((e) => this._canManageIgnoredWords = e.canManage).catch(() => {
    });
    const s = await this.getContext(C);
    this._contentKey = s?.getUnique()?.toString();
    const t = n(this, a, $).call(this);
    t && (n(this, a, u).call(this, t.result), this._scannedAt = t.scannedAt);
  }
  render() {
    const s = this._elapsedSeconds >= U ? ` (${this._elapsedSeconds}s)` : "";
    return r`
      <uui-box headline="Page Grammar Scan">
        <div slot="header">Spelling and grammar review of this page's text</div>
        <div class="actions">
          <uui-button
            label="Scan this page"
            look="primary"
            color="default"
            state=${this._isLoading ? "waiting" : void 0}
            ?disabled=${this._isLoading || !this._contentKey}
            @click=${R(this, g)}
          >Scan this page</uui-button>
        </div>
        ${this._isLoading ? r`<p class="status-message loading-message" role="status"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Scanning this page - checking spelling and grammar, this can take a little while${s}...</span></p>` : d}
        ${this._error ? r`<p class="error-message">${this._error}</p>` : d}
        ${this._result ? r`
              <div class="report-meta">
                ${this._scannedAt ? r`<span>Last scanned ${n(this, a, b).call(this, this._scannedAt)}</span>` : d}
              </div>
              <div class="summary-grid">
                <div class="summary-card"><span class="summary-label">Issues found</span><strong>${this._result.totalIssues}</strong></div>
                <div class="summary-card"><span class="summary-label">Fields checked</span><strong>${this._result.totalPropertiesChecked}</strong></div>
              </div>
            ` : d}
      </uui-box>

      ${this._result?.warnings.length ? r`
            <uui-box headline="Warnings">
              <ul class="warnings">${this._result.warnings.map((t) => r`<li>${t}</li>`)}</ul>
            </uui-box>
          ` : d}
      ${n(this, a, E).call(this)}
    `;
  }
};
a = /* @__PURE__ */ new WeakSet();
u = function(s) {
  this._result = s, this._rows = L(s);
};
g = /* @__PURE__ */ new WeakMap();
S = async function(s) {
  this._error = void 0;
  try {
    await M(s), this._result && this._scannedAt && (n(this, a, u).call(this, T(this._result, s)), n(this, a, f).call(this, this._result, this._scannedAt));
  } catch (t) {
    this._error = t instanceof Error ? t.message : "The word could not be ignored.";
  }
};
m = function() {
  return this._contentKey ? `${G}${this._contentKey}` : void 0;
};
$ = function() {
  const s = n(this, a, m).call(this);
  if (s)
    try {
      const t = sessionStorage.getItem(s);
      return t ? JSON.parse(t) : void 0;
    } catch {
      return;
    }
};
f = function(s, t) {
  const e = n(this, a, m).call(this);
  if (e)
    try {
      sessionStorage.setItem(e, JSON.stringify({ scannedAt: t, result: s }));
    } catch {
    }
};
b = function(s) {
  try {
    return new Date(s).toLocaleString();
  } catch {
    return s;
  }
};
E = function() {
  return r`
      <uui-box headline="Results" class="flush">
        ${this._result ? r`<div slot="header">${this._rows.length} issue${this._rows.length === 1 ? "" : "s"} on this page</div>` : d}
        ${this._result ? this._rows.length === 0 ? r`<p class="note">No spelling or grammar issues found on this page.</p>` : r`<wordsmith-issues-table
                ?can-ignore=${this._canManageIgnoredWords}
                .rows=${this._rows}
                @ignore-word=${(s) => n(this, a, S).call(this, s.detail)}
              ></wordsmith-issues-table>` : r`<p class="note">Scan this page to see its spelling and grammar issues here.</p>`}
      </uui-box>
    `;
};
i.styles = [
  K,
  x`
      :host {
        display: block;
        padding: var(--uui-size-layout-1);
      }

      uui-box + uui-box {
        margin-top: var(--uui-size-layout-1);
      }

      /* The table sits edge to edge in its box, like Umbraco's own dashboards. */
      uui-box.flush {
        --uui-box-default-padding: 0;
      }

      .note {
        margin: 0;
        padding: var(--uui-size-space-5, 16px);
        color: var(--uui-color-text-alt, #53606c);
      }

      .loading-message,
      .report-meta {
        margin-top: var(--uui-size-space-4, 12px);
      }

      .warnings {
        margin: 0;
        padding-left: 20px;
      }
    `
];
o([
  c()
], i.prototype, "_result", 2);
o([
  c()
], i.prototype, "_rows", 2);
o([
  c()
], i.prototype, "_scannedAt", 2);
o([
  c()
], i.prototype, "_error", 2);
o([
  c()
], i.prototype, "_contentKey", 2);
o([
  c()
], i.prototype, "_isLoading", 2);
o([
  c()
], i.prototype, "_elapsedSeconds", 2);
o([
  c()
], i.prototype, "_canManageIgnoredWords", 2);
i = o([
  A("grammar-checker-workspace-view")
], i);
const Y = i;
export {
  i as GrammarCheckerWorkspaceViewElement,
  Y as default
};
//# sourceMappingURL=grammar-checker-workspace-view.element-C6P5cDMy.js.map
