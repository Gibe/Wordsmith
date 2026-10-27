import { LitElement as U, nothing as d, html as o, css as z, state as u, customElement as F } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as H } from "@umbraco-cms/backoffice/element-api";
import { UmbModalToken as N, umbOpenModal as V } from "@umbraco-cms/backoffice/modal";
import { UMB_NOTIFICATION_CONTEXT as B } from "@umbraco-cms/backoffice/notification";
import { g as j, s as X, a as I, e as Y, l as G } from "./grammar-checker.client-CbvyylW0.js";
import { g as q, a as J } from "./ignored-words.client-BLRJJaxB.js";
import { s as K, i as Q, t as Z } from "./fix-basket-BVviR5hL.js";
import { f as ss, w as es } from "./issues-table.element-BI-HX6Rn.js";
import { w as ts } from "./scan-result.utils-COXQOHlq.js";
import { w as is } from "./wordsmith-styles-DOm0LlAo.js";
const as = 5;
function rs(e, s = 0) {
  const t = s >= as ? ` (${s}s)` : "";
  if (e?.state === "running" && e.total > 0) {
    const { completed: n, total: r } = e, h = Math.min(100, Math.round(n / r * 100));
    return n >= r ? { message: `Checked all ${r} text field${r === 1 ? "" : "s"} - saving the report...${t}`, percent: 100 } : { message: `Checking ${n} of ${r} text field${r === 1 ? "" : "s"}...${t}`, percent: h };
  }
  return e?.state === "complete" ? { message: `Saving the report...${t}`, percent: 100 } : { message: `Scanning content and saving report...${t}` };
}
function os() {
  if (typeof crypto < "u" && typeof crypto.randomUUID == "function")
    return crypto.randomUUID();
  const e = new Uint8Array(16);
  crypto.getRandomValues(e), e[6] = e[6] & 15 | 64, e[8] = e[8] & 63 | 128;
  const s = Array.from(e, (t) => t.toString(16).padStart(2, "0")).join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}
const ns = "Wordsmith.Modal.ApplyFixes", ls = new N(
  ns,
  { modal: { type: "sidebar", size: "large" } }
);
var cs = Object.defineProperty, us = Object.getOwnPropertyDescriptor, E = (e) => {
  throw TypeError(e);
}, c = (e, s, t, n) => {
  for (var r = n > 1 ? void 0 : n ? us(s, t) : s, h = e.length - 1, p; h >= 0; h--)
    (p = e[h]) && (r = (n ? p(s, t, r) : p(r)) || r);
  return n && r && cs(s, t, r), r;
}, S = (e, s, t) => s.has(e) || E("Cannot " + t), f = (e, s, t) => (S(e, s, "read from private field"), t ? t.call(e) : s.get(e)), g = (e, s, t) => s.has(e) ? E("Cannot add the same private member more than once") : s instanceof WeakSet ? s.add(e) : s.set(e, t), a = (e, s, t) => (S(e, s, "access private method"), t), i, b, _, y, v, w, m, k, L, P, x, M, R, $, C, A, W, T, D, O;
let l = class extends H(U) {
  constructor() {
    super(...arguments), g(this, i), this._rows = [], this._history = [], this._isLoading = !1, this._scanElapsedSeconds = 0, this._isHistoryLoading = !1, this._isExporting = !1, this._canIgnoreWords = !1, this._fixes = /* @__PURE__ */ new Map(), g(this, v, async (e) => {
      const s = e.currentTarget;
      s.state = "waiting", this._isLoading = !0, this._error = void 0, this._scanProgress = void 0, this._scanElapsedSeconds = 0;
      const t = os(), n = Date.now();
      let r = !1;
      const h = setInterval(async () => {
        if (this._scanElapsedSeconds = Math.round((Date.now() - n) / 1e3), !r) {
          r = !0;
          try {
            this._scanProgress = await j(t);
          } catch {
          } finally {
            r = !1;
          }
        }
      }, 1e3);
      try {
        a(this, i, _).call(this, await X(t)), await a(this, i, y).call(this, !1), s.state = "success";
      } catch (p) {
        this._error = p instanceof Error ? p.message : "The scan failed.", s.state = "failed";
      } finally {
        clearInterval(h), this._isLoading = !1;
      }
    }), g(this, w, async (e, s) => {
      const t = e.currentTarget;
      t.state = "waiting", this._error = void 0;
      try {
        a(this, i, _).call(this, await I(s)), t.state = void 0, await this.updateComplete, this.shadowRoot?.getElementById("site-scan")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (n) {
        this._error = n instanceof Error ? n.message : "The report could not be opened.", t.state = "failed";
      }
    }), g(this, m, async (e) => {
      if (e) {
        this._error = void 0, this._isExporting = !0;
        try {
          const { blob: s, fileName: t } = await Y(e), n = URL.createObjectURL(s), r = document.createElement("a");
          r.href = n, r.download = t, r.click(), URL.revokeObjectURL(n);
        } catch (s) {
          this._error = s instanceof Error ? s.message : "The report export failed.";
        } finally {
          this._isExporting = !1;
        }
      }
    });
  }
  connectedCallback() {
    super.connectedCallback(), a(this, i, y).call(this, !0), q().then((e) => this._canIgnoreWords = e.canManage).catch(() => {
    });
  }
  render() {
    return o`
      <uui-box id="site-scan" headline="Site Content Scan">
        <div slot="header">Spelling (Hunspell) and grammar/style (Umbraco.AI) review, with saved reporting</div>
        <div class="actions">
          <uui-button
            label="Scan site"
            color="default"
            look="primary"
            state=${this._isLoading ? "waiting" : void 0}
            ?disabled=${this._isLoading}
            @click=${f(this, v)}
          >Scan Site</uui-button>
          <uui-button
            label="Export report"
            look="secondary"
            ?disabled=${!this._result?.reportId || this._isExporting}
            @click=${() => f(this, m).call(this, this._result?.reportId)}
          >Export report</uui-button>
        </div>
        ${this._isLoading ? a(this, i, C).call(this) : d}
        ${this._error ? o`<p class="error-message">${this._error}</p>` : d}
        ${a(this, i, A).call(this)}
      </uui-box>

      ${a(this, i, W).call(this)}
      ${a(this, i, T).call(this)}
      ${a(this, i, D).call(this)}
      ${a(this, i, O).call(this)}
    `;
  }
};
i = /* @__PURE__ */ new WeakSet();
b = function(e) {
  this._result = e, this._rows = ss(e);
  const s = new Set(this._rows.map((t) => t.id));
  [...this._fixes.keys()].some((t) => !s.has(t)) && (this._fixes = new Map([...this._fixes].filter(([t]) => s.has(t))));
};
_ = function(e) {
  this._fixes = /* @__PURE__ */ new Map(), a(this, i, b).call(this, e);
};
y = async function(e) {
  this._isHistoryLoading = !0, this._historyError = void 0;
  try {
    this._history = await G(), e && this._history.length > 0 && a(this, i, _).call(this, await I(this._history[0].reportId));
  } catch (s) {
    this._historyError = s instanceof Error ? s.message : "The report history failed to load.";
  } finally {
    this._isHistoryLoading = !1;
  }
};
v = /* @__PURE__ */ new WeakMap();
w = /* @__PURE__ */ new WeakMap();
m = /* @__PURE__ */ new WeakMap();
k = async function(e) {
  this._error = void 0;
  try {
    await J(e), this._result && a(this, i, b).call(this, ts(this._result, e));
  } catch (s) {
    this._error = s instanceof Error ? s.message : "The word could not be ignored.";
  }
};
L = function(e) {
  this._fixes = new Map(this._fixes).set(e.row.id, Z(e.row, e.suggestion));
};
P = function(e) {
  const s = new Map(this._fixes);
  s.delete(e), this._fixes = s;
};
x = async function(e, s) {
  (await this.getContext(B))?.peek(e, { data: { message: s } });
};
M = async function() {
  const e = [...this._fixes.values()];
  if (e.length === 0)
    return;
  let s;
  try {
    s = await V(this, ls, { data: { fixes: e } });
  } catch {
    return;
  }
  if (!s)
    return;
  s.appliedIds.length > 0 && this._result && a(this, i, b).call(this, es(this._result, new Set(s.appliedIds)));
  const t = `${s.appliedIds.length} fix${s.appliedIds.length === 1 ? "" : "es"}`, n = `${s.savedPages} page${s.savedPages === 1 ? "" : "s"}`;
  s.failedPages.length > 0 ? a(this, i, x).call(this, "warning", `Applied ${t} to ${n}, but ${s.failedPages.length} page${s.failedPages.length === 1 ? "" : "s"} could not be updated.`) : s.appliedIds.length > 0 && a(this, i, x).call(this, "positive", `Applied ${t} to ${n}${s.publishedPages > 0 ? ` and published ${s.publishedPages}` : ""}. Run a new scan to refresh the report.`);
};
R = function() {
  return !!(this._result?.reportId && this._history[0]?.reportId === this._result.reportId);
};
$ = function(e) {
  return new Intl.DateTimeFormat(void 0, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(e));
};
C = function() {
  const { message: e, percent: s } = rs(this._scanProgress, this._scanElapsedSeconds);
  return o`
      <div class="scan-progress" role="status" aria-live="polite">
        <p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>${e}</span></p>
        ${s !== void 0 ? o`<uui-progress-bar .progress=${s}></uui-progress-bar>` : d}
      </div>
    `;
};
A = function() {
  return this._result ? o`
      <div class="report-meta">
        <span>${a(this, i, R).call(this) ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt ? o`<span>Scanned ${a(this, i, $).call(this, this._result.createdAt)}</span>` : d}
      </div>
      <div class="summary-grid">
        <div class="summary-card">
          <span class="summary-label">Pages with issues</span>
          <strong>${this._result.pages.length}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Issues found</span>
          <strong>${this._result.totalIssues}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Nodes scanned</span>
          <strong>${this._result.totalNodesScanned}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Fields checked</span>
          <strong>${this._result.totalPropertiesChecked}</strong>
        </div>
      </div>
    ` : o`<p class="status-message">Run a scan to review spelling and grammar issues across your site.</p>`;
};
W = function() {
  return this._result?.warnings.length ? o`
      <uui-box headline="Warnings">
        <ul class="warnings">
          ${this._result.warnings.map((e) => o`<li>${e}</li>`)}
        </ul>
      </uui-box>
    ` : d;
};
T = function() {
  const e = this._result?.pages.length ?? 0;
  return o`
      <uui-box id="results" headline="Results" class="flush">
        ${this._result ? o`<div slot="header">${this._rows.length} issue${this._rows.length === 1 ? "" : "s"} across ${e} page${e === 1 ? "" : "s"}</div>` : d}
        ${this._result ? this._rows.length === 0 ? o`<p class="note">No spelling or grammar issues found in this report.</p>` : o`<wordsmith-issues-table
                show-page
                show-fixes
                ?can-ignore=${this._canIgnoreWords}
                .rows=${this._rows}
                .fixes=${new Map([...this._fixes].map(([s, t]) => [s, t.suggestion]))}
                @ignore-word=${(s) => a(this, i, k).call(this, s.detail)}
                @add-fix=${(s) => a(this, i, L).call(this, s.detail)}
                @remove-fix=${(s) => a(this, i, P).call(this, s.detail)}
              ></wordsmith-issues-table>` : o`<p class="note">Run a scan, or open a saved report below, to see the issues found.</p>`}
      </uui-box>
    `;
};
D = function() {
  return o`
      <uui-box id="history" headline="Report history" class="flush">
        ${this._isHistoryLoading ? o`<p class="note status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>` : d}
        ${this._historyError ? o`<p class="note error-message">${this._historyError}</p>` : d}
        ${this._history.length === 0 && !this._isHistoryLoading ? o`<p class="note">No saved reports yet. Run your first site scan to create one.</p>` : o`
              <uui-table aria-label="Saved scan reports">
                <uui-table-head>
                  <uui-table-head-cell>Scanned</uui-table-head-cell>
                  <uui-table-head-cell>Issues</uui-table-head-cell>
                  <uui-table-head-cell>Pages</uui-table-head-cell>
                  <uui-table-head-cell></uui-table-head-cell>
                </uui-table-head>
                ${this._history.map(
    (e) => o`
                    <uui-table-row class=${this._result?.reportId === e.reportId ? "active" : ""}>
                      <uui-table-cell>
                        <strong>${a(this, i, $).call(this, e.createdAt)}</strong>
                        ${this._result?.reportId === e.reportId ? o`<uui-tag look="secondary" compact>Viewing</uui-tag>` : d}
                      </uui-table-cell>
                      <uui-table-cell>${e.totalIssues}</uui-table-cell>
                      <uui-table-cell>${e.pageCount}</uui-table-cell>
                      <uui-table-cell>
                        <div class="actions">
                          <uui-button compact label="View report" look="secondary" @click=${(s) => f(this, w).call(this, s, e.reportId)}>View</uui-button>
                          <uui-button compact label="Export report" look="outline" @click=${() => f(this, m).call(this, e.reportId)}>Export</uui-button>
                        </div>
                      </uui-table-cell>
                    </uui-table-row>
                  `
  )}
              </uui-table>
            `}
      </uui-box>
    `;
};
O = function() {
  if (this._fixes.size === 0)
    return d;
  const { fixes: e, pages: s } = K([...this._fixes.values()]), t = this._rows.filter((n) => Q(n.issue)).length;
  return o`
      <div class="fix-bar" role="region" aria-label="Fixes to apply">
        <span class="fix-count">
          <strong>${e} of ${t}</strong> fix${t === 1 ? "" : "es"} added
          <span class="muted">across ${s} page${s === 1 ? "" : "s"}</span>
        </span>
        <span class="actions">
          <uui-button label="Clear all added fixes" look="outline" @click=${() => this._fixes = /* @__PURE__ */ new Map()}>Clear</uui-button>
          <uui-button label="Review and apply the added fixes" look="primary" color="positive" @click=${() => a(this, i, M).call(this)}>Review and apply</uui-button>
        </span>
      </div>
    `;
};
l.styles = [
  is,
  z`
      :host {
        display: block;
        padding: var(--uui-size-layout-1);
      }

      uui-box + uui-box {
        margin-top: var(--uui-size-layout-1);
      }

      /* Tables sit edge to edge in their box, like Umbraco's own dashboards. */
      uui-box.flush {
        --uui-box-default-padding: 0;
      }

      .note {
        margin: 0;
        padding: var(--uui-size-space-5, 16px);
      }

      .scan-progress {
        margin-top: var(--uui-size-space-4, 12px);
      }

      /* Stays in view at the bottom of the scrolling page while fixes are being added. */
      .fix-bar {
        position: sticky;
        bottom: 0;
        z-index: 10;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: var(--uui-size-space-4, 12px);
        margin-top: var(--uui-size-layout-1);
        padding: var(--uui-size-space-4, 12px) var(--uui-size-space-5, 16px);
        border: 1px solid var(--uui-color-border, #d6dde5);
        border-radius: var(--uui-border-radius, 3px);
        background: var(--uui-color-surface, #fff);
        box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.12);
      }

      .fix-count .muted {
        margin-left: var(--uui-size-space-2, 6px);
        color: var(--uui-color-text-alt, #53606c);
      }

      .scan-progress uui-progress-bar {
        margin-top: 8px;
        max-width: 480px;
      }

      .report-meta {
        margin-top: var(--uui-size-space-4, 12px);
      }

      .warnings {
        margin: 0;
        padding-left: 20px;
      }

      uui-table-row.active {
        background: var(--uui-color-surface-alt, #f3f5f7);
      }

      uui-table-cell uui-tag {
        margin-left: var(--uui-size-space-2, 6px);
      }
    `
];
c([
  u()
], l.prototype, "_result", 2);
c([
  u()
], l.prototype, "_rows", 2);
c([
  u()
], l.prototype, "_history", 2);
c([
  u()
], l.prototype, "_error", 2);
c([
  u()
], l.prototype, "_historyError", 2);
c([
  u()
], l.prototype, "_isLoading", 2);
c([
  u()
], l.prototype, "_scanProgress", 2);
c([
  u()
], l.prototype, "_scanElapsedSeconds", 2);
c([
  u()
], l.prototype, "_isHistoryLoading", 2);
c([
  u()
], l.prototype, "_isExporting", 2);
c([
  u()
], l.prototype, "_canIgnoreWords", 2);
c([
  u()
], l.prototype, "_fixes", 2);
l = c([
  F("wordsmith-dashboard")
], l);
const xs = l;
export {
  l as WordsmithDashboardElement,
  xs as default
};
//# sourceMappingURL=dashboard.element-BLlaZRqL.js.map
