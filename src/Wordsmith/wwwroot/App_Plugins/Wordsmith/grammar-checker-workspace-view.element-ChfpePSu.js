import { LitElement as F, nothing as d, html as r, css as R, state as h, customElement as L } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as D } from "@umbraco-cms/backoffice/element-api";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT as P } from "@umbraco-cms/backoffice/document";
import { UmbModalToken as N, umbOpenModal as V } from "@umbraco-cms/backoffice/modal";
import { UMB_NOTIFICATION_CONTEXT as K } from "@umbraco-cms/backoffice/notification";
import { UmbVariantId as U } from "@umbraco-cms/backoffice/variant";
import { c as G } from "./grammar-checker.client-B9mBlS1S.js";
import { g as z, a as X } from "./ignored-words.client-BLRJJaxB.js";
import { f as H, w as q } from "./issues-table.element-AxCREsGS.js";
import { a as B, c as J } from "./fix-locator-CxxtxmDz.js";
import { i as Y, a as Q, t as y } from "./fix-basket-BVviR5hL.js";
import { w as Z } from "./scan-result.utils-COXQOHlq.js";
import { w as j } from "./wordsmith-styles-DOm0LlAo.js";
const tt = "Wordsmith.Modal.PreviewFixes", st = new N(
  tt,
  { modal: { type: "sidebar", size: "large" } }
);
var et = Object.defineProperty, it = Object.getOwnPropertyDescriptor, S = (t) => {
  throw TypeError(t);
}, l = (t, s, e, o) => {
  for (var c = o > 1 ? void 0 : o ? it(s, e) : s, p = t.length - 1, g; p >= 0; p--)
    (g = t[p]) && (c = (o ? g(s, e, c) : g(c)) || c);
  return o && c && et(s, e, c), c;
}, v = (t, s, e) => s.has(t) || S("Cannot " + e), $ = (t, s, e) => (v(t, s, "read from private field"), e ? e.call(t) : s.get(t)), m = (t, s, e) => s.has(t) ? S("Cannot add the same private member more than once") : s instanceof WeakSet ? s.add(t) : s.set(t, e), at = (t, s, e, o) => (v(t, s, "write to private field"), s.set(t, e), e), a = (t, s, e) => (v(t, s, "access private method"), e), _, i, u, I, w, E, b, A, M, k, O, x, W, f, C, T;
const nt = 2, rt = `wordsmith:scan-node:v${nt}:`, ot = 5;
let n = class extends D(F) {
  constructor() {
    super(...arguments), m(this, i), this._rows = [], this._isLoading = !1, this._elapsedSeconds = 0, this._canManageIgnoredWords = !1, this._fixes = /* @__PURE__ */ new Map(), m(this, _), m(this, w, async () => {
      if (!this._contentKey) {
        this._error = "The current page could not be identified for scanning.";
        return;
      }
      this._isLoading = !0, this._error = void 0, this._elapsedSeconds = 0;
      const t = Date.now(), s = setInterval(() => this._elapsedSeconds = Math.round((Date.now() - t) / 1e3), 1e3);
      try {
        a(this, i, I).call(this, await G(this._contentKey)), this._scannedAt = (/* @__PURE__ */ new Date()).toISOString(), a(this, i, f).call(this, this._result, this._scannedAt);
      } catch (e) {
        this._error = e instanceof Error ? e.message : "The page scan failed.";
      } finally {
        clearInterval(s), this._isLoading = !1;
      }
    });
  }
  async connectedCallback() {
    super.connectedCallback(), z().then((e) => this._canManageIgnoredWords = e.canManage).catch(() => {
    });
    const t = await this.getContext(P);
    at(this, _, t), this._contentKey = t?.getUnique()?.toString();
    const s = a(this, i, W).call(this);
    s && (a(this, i, u).call(this, s.result), this._scannedAt = s.scannedAt);
  }
  render() {
    const t = this._elapsedSeconds >= ot ? ` (${this._elapsedSeconds}s)` : "";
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
            @click=${$(this, w)}
          >Scan this page</uui-button>
        </div>
        ${this._isLoading ? r`<p class="status-message loading-message" role="status"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Scanning this page - checking spelling and grammar, this can take a little while${t}...</span></p>` : d}
        ${this._error ? r`<p class="error-message">${this._error}</p>` : d}
        ${this._result ? r`
              <div class="report-meta">
                ${this._scannedAt ? r`<span>Last scanned ${a(this, i, C).call(this, this._scannedAt)}</span>` : d}
              </div>
              <div class="summary-grid">
                <div class="summary-card"><span class="summary-label">Issues found</span><strong>${this._result.totalIssues}</strong></div>
                <div class="summary-card"><span class="summary-label">Fields checked</span><strong>${this._result.totalPropertiesChecked}</strong></div>
              </div>
            ` : d}
      </uui-box>

      ${this._result?.warnings.length ? r`
            <uui-box headline="Warnings">
              <ul class="warnings">${this._result.warnings.map((s) => r`<li>${s}</li>`)}</ul>
            </uui-box>
          ` : d}
      ${a(this, i, T).call(this)}
      <wordsmith-fix-bar
        .count=${this._fixes.size}
        .total=${this._rows.filter((s) => Y(s.issue)).length}
        @clear=${() => this._fixes = /* @__PURE__ */ new Map()}
        @apply=${() => a(this, i, O).call(this)}
      ></wordsmith-fix-bar>
    `;
  }
};
_ = /* @__PURE__ */ new WeakMap();
i = /* @__PURE__ */ new WeakSet();
u = function(t) {
  this._result = t, this._rows = H(t);
  const s = new Set(this._rows.map((e) => e.id));
  [...this._fixes.keys()].some((e) => !s.has(e)) && (this._fixes = new Map([...this._fixes].filter(([e]) => s.has(e))));
};
I = function(t) {
  this._fixes = /* @__PURE__ */ new Map(), a(this, i, u).call(this, t);
};
w = /* @__PURE__ */ new WeakMap();
E = async function(t) {
  this._error = void 0;
  try {
    await X(t), this._result && this._scannedAt && (a(this, i, u).call(this, Z(this._result, t)), a(this, i, f).call(this, this._result, this._scannedAt));
  } catch (s) {
    this._error = s instanceof Error ? s.message : "The word could not be ignored.";
  }
};
b = function(t) {
  const s = new Map(this._fixes);
  for (const e of t)
    s.set(e.row.id, y(e.row, e.suggestion));
  this._fixes = s;
};
A = function(t) {
  this._fixes = new Map(this._fixes).set(t.row.id, y(t.row, t.suggestion));
};
M = function(t) {
  const s = new Map(this._fixes);
  s.delete(t), this._fixes = s;
};
k = async function(t, s) {
  (await this.getContext(K))?.peek(t, { data: { message: s } });
};
O = async function() {
  const t = $(this, _), s = [...this._fixes.values()];
  if (!t || s.length === 0)
    return;
  const e = B(t.getValues() ?? [], s.map(Q));
  try {
    await V(this, st, { data: { changes: e.changes, failed: e.failed } });
  } catch {
    return;
  }
  for (const { alias: c, value: p } of J(e))
    await t.setPropertyValue(c, p, U.CreateInvariant());
  this._result && this._scannedAt && e.applied.length > 0 && (a(this, i, u).call(this, q(this._result, new Set(e.applied))), a(this, i, f).call(this, this._result, this._scannedAt));
  const o = e.applied.length;
  o > 0 && a(this, i, k).call(this, "positive", `Applied ${o} fix${o === 1 ? "" : "es"} to the editor. Save or publish the page to keep ${o === 1 ? "it" : "them"}.`);
};
x = function() {
  return this._contentKey ? `${rt}${this._contentKey}` : void 0;
};
W = function() {
  const t = a(this, i, x).call(this);
  if (t)
    try {
      const s = sessionStorage.getItem(t);
      return s ? JSON.parse(s) : void 0;
    } catch {
      return;
    }
};
f = function(t, s) {
  const e = a(this, i, x).call(this);
  if (e)
    try {
      sessionStorage.setItem(e, JSON.stringify({ scannedAt: s, result: t }));
    } catch {
    }
};
C = function(t) {
  try {
    return new Date(t).toLocaleString();
  } catch {
    return t;
  }
};
T = function() {
  return r`
      <uui-box headline="Results" class="flush">
        ${this._result ? r`<div slot="header">${this._rows.length} issue${this._rows.length === 1 ? "" : "s"} on this page</div>` : d}
        ${this._result ? this._rows.length === 0 ? r`<p class="note">No spelling or grammar issues found on this page.</p>` : r`<wordsmith-issues-table
                show-fixes
                ?can-ignore=${this._canManageIgnoredWords}
                .rows=${this._rows}
                .fixes=${new Map([...this._fixes].map(([t, s]) => [t, s.suggestion]))}
                @ignore-word=${(t) => a(this, i, E).call(this, t.detail)}
                @add-fix=${(t) => a(this, i, A).call(this, t.detail)}
                @add-fixes=${(t) => a(this, i, b).call(this, t.detail)}
                @remove-fix=${(t) => a(this, i, M).call(this, t.detail)}
              ></wordsmith-issues-table>` : r`<p class="note">Scan this page to see its spelling and grammar issues here.</p>`}
      </uui-box>
    `;
};
n.styles = [
  j,
  R`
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
l([
  h()
], n.prototype, "_result", 2);
l([
  h()
], n.prototype, "_rows", 2);
l([
  h()
], n.prototype, "_scannedAt", 2);
l([
  h()
], n.prototype, "_error", 2);
l([
  h()
], n.prototype, "_contentKey", 2);
l([
  h()
], n.prototype, "_isLoading", 2);
l([
  h()
], n.prototype, "_elapsedSeconds", 2);
l([
  h()
], n.prototype, "_canManageIgnoredWords", 2);
l([
  h()
], n.prototype, "_fixes", 2);
n = l([
  L("grammar-checker-workspace-view")
], n);
const yt = n;
export {
  n as GrammarCheckerWorkspaceViewElement,
  yt as default
};
//# sourceMappingURL=grammar-checker-workspace-view.element-ChfpePSu.js.map
