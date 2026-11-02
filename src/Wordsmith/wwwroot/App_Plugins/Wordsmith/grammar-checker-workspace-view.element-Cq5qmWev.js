import { LitElement as L, nothing as u, html as l, css as D, state as d, customElement as P } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as N } from "@umbraco-cms/backoffice/element-api";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT as V } from "@umbraco-cms/backoffice/document";
import { UmbModalToken as K, umbOpenModal as U } from "@umbraco-cms/backoffice/modal";
import { UMB_NOTIFICATION_CONTEXT as G } from "@umbraco-cms/backoffice/notification";
import { UmbVariantId as z } from "@umbraco-cms/backoffice/variant";
import { c as X } from "./grammar-checker.client-B9mBlS1S.js";
import { g as H, a as q } from "./ignored-words.client-BLRJJaxB.js";
import { f as B, w as J, a as Y } from "./issues-table.element-Aw_Ytzmr.js";
import { a as Q, c as Z } from "./fix-locator-DEHrAK4-.js";
import { i as $, r as j, b as S, t as v, a as ss } from "./fix-basket-DBfkszst.js";
import { w as ts } from "./scan-result.utils-COXQOHlq.js";
import { w as es } from "./wordsmith-styles-DOm0LlAo.js";
const is = "Wordsmith.Modal.PreviewFixes", as = new K(
  is,
  { modal: { type: "sidebar", size: "large" } }
);
var ns = Object.defineProperty, rs = Object.getOwnPropertyDescriptor, I = (s) => {
  throw TypeError(s);
}, h = (s, t, e, n) => {
  for (var c = n > 1 ? void 0 : n ? rs(t, e) : t, r = s.length - 1, p; r >= 0; r--)
    (p = s[r]) && (c = (n ? p(t, e, c) : p(c)) || c);
  return n && c && ns(t, e, c), c;
}, x = (s, t, e) => t.has(s) || I("Cannot " + e), b = (s, t, e) => (x(s, t, "read from private field"), e ? e.call(s) : t.get(s)), m = (s, t, e) => t.has(s) ? I("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(s) : t.set(s, e), os = (s, t, e, n) => (x(s, t, "write to private field"), t.set(s, e), e), a = (s, t, e) => (x(s, t, "access private method"), e), f, i, _, E, w, A, M, k, O, C, W, y, T, g, F, R;
const cs = 2, ls = `wordsmith:scan-node:v${cs}:`, hs = 5;
let o = class extends N(L) {
  constructor() {
    super(...arguments), m(this, i), this._rows = [], this._isLoading = !1, this._elapsedSeconds = 0, this._canManageIgnoredWords = !1, this._fixes = /* @__PURE__ */ new Map(), m(this, f), m(this, w, async () => {
      if (!this._contentKey) {
        this._error = "The current page could not be identified for scanning.";
        return;
      }
      this._isLoading = !0, this._error = void 0, this._elapsedSeconds = 0;
      const s = Date.now(), t = setInterval(() => this._elapsedSeconds = Math.round((Date.now() - s) / 1e3), 1e3);
      try {
        a(this, i, E).call(this, await X(this._contentKey)), this._scannedAt = (/* @__PURE__ */ new Date()).toISOString(), a(this, i, g).call(this, this._result, this._scannedAt);
      } catch (e) {
        this._error = e instanceof Error ? e.message : "The page scan failed.";
      } finally {
        clearInterval(t), this._isLoading = !1;
      }
    });
  }
  async connectedCallback() {
    super.connectedCallback(), H().then((e) => this._canManageIgnoredWords = e.canManage).catch(() => {
    });
    const s = await this.getContext(V);
    os(this, f, s), this._contentKey = s?.getUnique()?.toString();
    const t = a(this, i, T).call(this);
    t && (a(this, i, _).call(this, t.result), this._scannedAt = t.scannedAt);
  }
  render() {
    const s = this._elapsedSeconds >= hs ? ` (${this._elapsedSeconds}s)` : "";
    return l`
      <uui-box headline="Page Grammar Scan">
        <div slot="header">Spelling and grammar review of this page's text</div>
        <div class="actions">
          <uui-button
            label="Scan this page"
            look="primary"
            color="default"
            state=${this._isLoading ? "waiting" : void 0}
            ?disabled=${this._isLoading || !this._contentKey}
            @click=${b(this, w)}
          >Scan this page</uui-button>
        </div>
        ${this._isLoading ? l`<p class="status-message loading-message" role="status"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Scanning this page - checking spelling and grammar, this can take a little while${s}...</span></p>` : u}
        ${this._error ? l`<p class="error-message">${this._error}</p>` : u}
        ${this._result ? l`
              <div class="report-meta">
                ${this._scannedAt ? l`<span>Last scanned ${a(this, i, F).call(this, this._scannedAt)}</span>` : u}
              </div>
              <div class="summary-grid">
                <div class="summary-card"><span class="summary-label">Issues found</span><strong>${this._result.totalIssues}</strong></div>
                <div class="summary-card"><span class="summary-label">Fields checked</span><strong>${this._result.totalPropertiesChecked}</strong></div>
              </div>
            ` : u}
      </uui-box>

      ${this._result?.warnings.length ? l`
            <uui-box headline="Warnings">
              <ul class="warnings">${this._result.warnings.map((t) => l`<li>${t}</li>`)}</ul>
            </uui-box>
          ` : u}
      ${a(this, i, R).call(this)}
      <wordsmith-fix-bar
        .count=${this._fixes.size}
        .total=${this._rows.filter((t) => $(t.issue)).length}
        @clear=${() => this._fixes = /* @__PURE__ */ new Map()}
        @apply=${() => a(this, i, W).call(this)}
      ></wordsmith-fix-bar>
    `;
  }
};
f = /* @__PURE__ */ new WeakMap();
i = /* @__PURE__ */ new WeakSet();
_ = function(s) {
  this._result = s, this._rows = B(s), this._fixes = j(this._rows, this._fixes);
};
E = function(s) {
  this._fixes = /* @__PURE__ */ new Map(), a(this, i, _).call(this, s);
};
w = /* @__PURE__ */ new WeakMap();
A = async function(s) {
  this._error = void 0;
  try {
    await q(s), this._result && this._scannedAt && (a(this, i, _).call(this, ts(this._result, s)), a(this, i, g).call(this, this._result, this._scannedAt));
  } catch (t) {
    this._error = t instanceof Error ? t.message : "The word could not be ignored.";
  }
};
M = function(s) {
  const t = new Map(this._fixes);
  for (const e of s)
    t.set(e.row.id, v(e.row, e.suggestion));
  this._fixes = t;
};
k = function(s) {
  this._fixes = new Map(this._fixes).set(s.row.id, v(s.row, s.suggestion));
};
O = function(s) {
  const t = new Map(this._fixes);
  t.delete(s), this._fixes = t;
};
C = async function(s, t) {
  (await this.getContext(G))?.peek(s, { data: { message: t } });
};
W = async function() {
  const s = b(this, f), t = [...this._fixes.values()];
  if (!s || t.length === 0)
    return;
  const e = this._rows.filter((r) => $(r.issue) && !this._fixes.has(r.id)), n = Q(
    s.getValues() ?? [],
    t.map(S),
    e.map((r) => S(v(r, ss(r.issue)[0])))
  );
  try {
    await U(this, as, { data: { changes: n.changes, failed: n.failed } });
  } catch {
    return;
  }
  for (const { alias: r, value: p } of Z(n))
    await s.setPropertyValue(r, p, z.CreateInvariant());
  if (this._result && this._scannedAt && n.applied.length > 0) {
    const r = new Map(n.rebased.map((p) => [p.id, p.occurrenceIndex]));
    a(this, i, _).call(this, J(Y(this._result, r), new Set(n.applied))), a(this, i, g).call(this, this._result, this._scannedAt);
  }
  const c = n.applied.length;
  c > 0 && a(this, i, C).call(this, "positive", `Applied ${c} fix${c === 1 ? "" : "es"} to the editor. Save or publish the page to keep ${c === 1 ? "it" : "them"}.`);
};
y = function() {
  return this._contentKey ? `${ls}${this._contentKey}` : void 0;
};
T = function() {
  const s = a(this, i, y).call(this);
  if (s)
    try {
      const t = sessionStorage.getItem(s);
      return t ? JSON.parse(t) : void 0;
    } catch {
      return;
    }
};
g = function(s, t) {
  const e = a(this, i, y).call(this);
  if (e)
    try {
      sessionStorage.setItem(e, JSON.stringify({ scannedAt: t, result: s }));
    } catch {
    }
};
F = function(s) {
  try {
    return new Date(s).toLocaleString();
  } catch {
    return s;
  }
};
R = function() {
  return l`
      <uui-box headline="Results" class="flush">
        ${this._result ? l`<div slot="header">${this._rows.length} issue${this._rows.length === 1 ? "" : "s"} on this page</div>` : u}
        ${this._result ? this._rows.length === 0 ? l`<p class="note">No spelling or grammar issues found on this page.</p>` : l`<wordsmith-issues-table
                show-fixes
                ?can-ignore=${this._canManageIgnoredWords}
                .rows=${this._rows}
                .fixes=${new Map([...this._fixes].map(([s, t]) => [s, t.suggestion]))}
                @ignore-word=${(s) => a(this, i, A).call(this, s.detail)}
                @add-fix=${(s) => a(this, i, k).call(this, s.detail)}
                @add-fixes=${(s) => a(this, i, M).call(this, s.detail)}
                @remove-fix=${(s) => a(this, i, O).call(this, s.detail)}
              ></wordsmith-issues-table>` : l`<p class="note">Scan this page to see its spelling and grammar issues here.</p>`}
      </uui-box>
    `;
};
o.styles = [
  es,
  D`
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
h([
  d()
], o.prototype, "_result", 2);
h([
  d()
], o.prototype, "_rows", 2);
h([
  d()
], o.prototype, "_scannedAt", 2);
h([
  d()
], o.prototype, "_error", 2);
h([
  d()
], o.prototype, "_contentKey", 2);
h([
  d()
], o.prototype, "_isLoading", 2);
h([
  d()
], o.prototype, "_elapsedSeconds", 2);
h([
  d()
], o.prototype, "_canManageIgnoredWords", 2);
h([
  d()
], o.prototype, "_fixes", 2);
o = h([
  P("grammar-checker-workspace-view")
], o);
const Is = o;
export {
  o as GrammarCheckerWorkspaceViewElement,
  Is as default
};
//# sourceMappingURL=grammar-checker-workspace-view.element-Cq5qmWev.js.map
