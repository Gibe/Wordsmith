import { LitElement as U, nothing as h, html as o, css as F, state as u, customElement as H } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as z } from "@umbraco-cms/backoffice/element-api";
import { UmbModalToken as N, umbOpenModal as V } from "@umbraco-cms/backoffice/modal";
import { UMB_NOTIFICATION_CONTEXT as B } from "@umbraco-cms/backoffice/notification";
import { g as X, s as j, a as E, e as Y, l as G } from "./grammar-checker.client-CbvyylW0.js";
import { g as q, a as J } from "./ignored-words.client-BLRJJaxB.js";
import { f as K, w as Q } from "./issues-table.element-BpojkcRZ.js";
import { s as Z, i as ss, t as ts } from "./fix-basket-BVviR5hL.js";
import { w as es } from "./scan-result.utils-COXQOHlq.js";
import { w as is } from "./wordsmith-styles-DOm0LlAo.js";
const as = 5;
function rs(t, s = 0) {
  const e = s >= as ? ` (${s}s)` : "";
  if (t?.state === "running" && t.total > 0) {
    const { completed: n, total: a } = t, d = Math.min(100, Math.round(n / a * 100));
    return n >= a ? { message: `Checked all ${a} text field${a === 1 ? "" : "s"} - saving the report...${e}`, percent: 100 } : { message: `Checking ${n} of ${a} text field${a === 1 ? "" : "s"}...${e}`, percent: d };
  }
  return t?.state === "complete" ? { message: `Saving the report...${e}`, percent: 100 } : { message: `Scanning content and saving report...${e}` };
}
function os() {
  if (typeof crypto < "u" && typeof crypto.randomUUID == "function")
    return crypto.randomUUID();
  const t = new Uint8Array(16);
  crypto.getRandomValues(t), t[6] = t[6] & 15 | 64, t[8] = t[8] & 63 | 128;
  const s = Array.from(t, (e) => e.toString(16).padStart(2, "0")).join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}
const ns = "Wordsmith.Modal.ApplyFixes", ls = new N(
  ns,
  { modal: { type: "sidebar", size: "large" } }
);
var cs = Object.defineProperty, us = Object.getOwnPropertyDescriptor, S = (t) => {
  throw TypeError(t);
}, c = (t, s, e, n) => {
  for (var a = n > 1 ? void 0 : n ? us(s, e) : s, d = t.length - 1, p; d >= 0; d--)
    (p = t[d]) && (a = (n ? p(s, e, a) : p(a)) || a);
  return n && a && cs(s, e, a), a;
}, k = (t, s, e) => s.has(t) || S("Cannot " + e), f = (t, s, e) => (k(t, s, "read from private field"), e ? e.call(t) : s.get(t)), g = (t, s, e) => s.has(t) ? S("Cannot add the same private member more than once") : s instanceof WeakSet ? s.add(t) : s.set(t, e), r = (t, s, e) => (k(t, s, "access private method"), e), i, y, _, b, w, $, m, L, P, x, v, M, R, I, A, C, W, T, D, O;
let l = class extends z(U) {
  constructor() {
    super(...arguments), g(this, i), this._rows = [], this._history = [], this._isLoading = !1, this._scanElapsedSeconds = 0, this._isHistoryLoading = !1, this._isExporting = !1, this._canIgnoreWords = !1, this._fixes = /* @__PURE__ */ new Map(), g(this, w, async (t) => {
      const s = t.currentTarget;
      s.state = "waiting", this._isLoading = !0, this._error = void 0, this._scanProgress = void 0, this._scanElapsedSeconds = 0;
      const e = os(), n = Date.now();
      let a = !1;
      const d = setInterval(async () => {
        if (this._scanElapsedSeconds = Math.round((Date.now() - n) / 1e3), !a) {
          a = !0;
          try {
            this._scanProgress = await X(e);
          } catch {
          } finally {
            a = !1;
          }
        }
      }, 1e3);
      try {
        r(this, i, _).call(this, await j(e)), await r(this, i, b).call(this, !1), s.state = "success";
      } catch (p) {
        this._error = p instanceof Error ? p.message : "The scan failed.", s.state = "failed";
      } finally {
        clearInterval(d), this._isLoading = !1;
      }
    }), g(this, $, async (t, s) => {
      const e = t.currentTarget;
      e.state = "waiting", this._error = void 0;
      try {
        r(this, i, _).call(this, await E(s)), e.state = void 0, await this.updateComplete, this.shadowRoot?.getElementById("site-scan")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (n) {
        this._error = n instanceof Error ? n.message : "The report could not be opened.", e.state = "failed";
      }
    }), g(this, m, async (t) => {
      if (t) {
        this._error = void 0, this._isExporting = !0;
        try {
          const { blob: s, fileName: e } = await Y(t), n = URL.createObjectURL(s), a = document.createElement("a");
          a.href = n, a.download = e, a.click(), URL.revokeObjectURL(n);
        } catch (s) {
          this._error = s instanceof Error ? s.message : "The report export failed.";
        } finally {
          this._isExporting = !1;
        }
      }
    });
  }
  connectedCallback() {
    super.connectedCallback(), r(this, i, b).call(this, !0), q().then((t) => this._canIgnoreWords = t.canManage).catch(() => {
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
            @click=${f(this, w)}
          >Scan Site</uui-button>
          <uui-button
            label="Export report"
            look="secondary"
            ?disabled=${!this._result?.reportId || this._isExporting}
            @click=${() => f(this, m).call(this, this._result?.reportId)}
          >Export report</uui-button>
        </div>
        ${this._isLoading ? r(this, i, A).call(this) : h}
        ${this._error ? o`<p class="error-message">${this._error}</p>` : h}
        ${r(this, i, C).call(this)}
      </uui-box>

      ${r(this, i, W).call(this)}
      ${r(this, i, T).call(this)}
      ${r(this, i, D).call(this)}
      ${r(this, i, O).call(this)}
    `;
  }
};
i = /* @__PURE__ */ new WeakSet();
y = function(t) {
  this._result = t, this._rows = K(t);
  const s = new Set(this._rows.map((e) => e.id));
  [...this._fixes.keys()].some((e) => !s.has(e)) && (this._fixes = new Map([...this._fixes].filter(([e]) => s.has(e))));
};
_ = function(t) {
  this._fixes = /* @__PURE__ */ new Map(), r(this, i, y).call(this, t);
};
b = async function(t) {
  this._isHistoryLoading = !0, this._historyError = void 0;
  try {
    this._history = await G(), t && this._history.length > 0 && r(this, i, _).call(this, await E(this._history[0].reportId));
  } catch (s) {
    this._historyError = s instanceof Error ? s.message : "The report history failed to load.";
  } finally {
    this._isHistoryLoading = !1;
  }
};
w = /* @__PURE__ */ new WeakMap();
$ = /* @__PURE__ */ new WeakMap();
m = /* @__PURE__ */ new WeakMap();
L = async function(t) {
  this._error = void 0;
  try {
    await J(t), this._result && r(this, i, y).call(this, es(this._result, t));
  } catch (s) {
    this._error = s instanceof Error ? s.message : "The word could not be ignored.";
  }
};
P = function(t) {
  this._fixes = new Map(this._fixes).set(t.row.id, ts(t.row, t.suggestion));
};
x = function(t) {
  const s = new Map(this._fixes);
  s.delete(t), this._fixes = s;
};
v = async function(t, s) {
  (await this.getContext(B))?.peek(t, { data: { message: s } });
};
M = async function() {
  const t = [...this._fixes.values()];
  if (t.length === 0)
    return;
  let s;
  try {
    s = await V(this, ls, { data: { fixes: t } });
  } catch {
    return;
  }
  if (!s)
    return;
  for (const a of s.excludedIds)
    r(this, i, x).call(this, a);
  s.appliedIds.length > 0 && this._result && r(this, i, y).call(this, Q(this._result, new Set(s.appliedIds)));
  const e = `${s.appliedIds.length} fix${s.appliedIds.length === 1 ? "" : "es"}`, n = `${s.savedPages} page${s.savedPages === 1 ? "" : "s"}`;
  s.failedPages.length > 0 ? r(this, i, v).call(this, "warning", `Applied ${e} to ${n}, but ${s.failedPages.length} page${s.failedPages.length === 1 ? "" : "s"} could not be updated.`) : s.appliedIds.length > 0 && r(this, i, v).call(this, "positive", `Applied ${e} to ${n}${s.publishedPages > 0 ? ` and published ${s.publishedPages}` : ""}. Run a new scan to refresh the report.`);
};
R = function() {
  return !!(this._result?.reportId && this._history[0]?.reportId === this._result.reportId);
};
I = function(t) {
  return new Intl.DateTimeFormat(void 0, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(t));
};
A = function() {
  const { message: t, percent: s } = rs(this._scanProgress, this._scanElapsedSeconds);
  return o`
      <div class="scan-progress" role="status" aria-live="polite">
        <p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>${t}</span></p>
        ${s !== void 0 ? o`<uui-progress-bar .progress=${s}></uui-progress-bar>` : h}
      </div>
    `;
};
C = function() {
  return this._result ? o`
      <div class="report-meta">
        <span>${r(this, i, R).call(this) ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt ? o`<span>Scanned ${r(this, i, I).call(this, this._result.createdAt)}</span>` : h}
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
          ${this._result.warnings.map((t) => o`<li>${t}</li>`)}
        </ul>
      </uui-box>
    ` : h;
};
T = function() {
  const t = this._result?.pages.length ?? 0;
  return o`
      <uui-box id="results" headline="Results" class="flush">
        ${this._result ? o`<div slot="header">${this._rows.length} issue${this._rows.length === 1 ? "" : "s"} across ${t} page${t === 1 ? "" : "s"}</div>` : h}
        ${this._result ? this._rows.length === 0 ? o`<p class="note">No spelling or grammar issues found in this report.</p>` : o`<wordsmith-issues-table
                show-page
                show-fixes
                ?can-ignore=${this._canIgnoreWords}
                .rows=${this._rows}
                .fixes=${new Map([...this._fixes].map(([s, e]) => [s, e.suggestion]))}
                @ignore-word=${(s) => r(this, i, L).call(this, s.detail)}
                @add-fix=${(s) => r(this, i, P).call(this, s.detail)}
                @remove-fix=${(s) => r(this, i, x).call(this, s.detail)}
              ></wordsmith-issues-table>` : o`<p class="note">Run a scan, or open a saved report below, to see the issues found.</p>`}
      </uui-box>
    `;
};
D = function() {
  return o`
      <uui-box id="history" headline="Report history" class="flush">
        ${this._isHistoryLoading ? o`<p class="note status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>` : h}
        ${this._historyError ? o`<p class="note error-message">${this._historyError}</p>` : h}
        ${this._history.length === 0 && !this._isHistoryLoading ? o`<p class="note">No saved reports yet. Run your first site scan to create one.</p>` : o`
              <uui-table aria-label="Saved scan reports">
                <uui-table-head>
                  <uui-table-head-cell>Scanned</uui-table-head-cell>
                  <uui-table-head-cell>Issues</uui-table-head-cell>
                  <uui-table-head-cell>Pages</uui-table-head-cell>
                  <uui-table-head-cell></uui-table-head-cell>
                </uui-table-head>
                ${this._history.map(
    (t) => o`
                    <uui-table-row class=${this._result?.reportId === t.reportId ? "active" : ""}>
                      <uui-table-cell>
                        <strong>${r(this, i, I).call(this, t.createdAt)}</strong>
                        ${this._result?.reportId === t.reportId ? o`<uui-tag look="secondary" compact>Viewing</uui-tag>` : h}
                      </uui-table-cell>
                      <uui-table-cell>${t.totalIssues}</uui-table-cell>
                      <uui-table-cell>${t.pageCount}</uui-table-cell>
                      <uui-table-cell>
                        <div class="actions">
                          <uui-button compact label="View report" look="secondary" @click=${(s) => f(this, $).call(this, s, t.reportId)}>View</uui-button>
                          <uui-button compact label="Export report" look="outline" @click=${() => f(this, m).call(this, t.reportId)}>Export</uui-button>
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
    return h;
  const { fixes: t, pages: s } = Z([...this._fixes.values()]);
  return o`
      <wordsmith-fix-bar
        .count=${t}
        .total=${this._rows.filter((e) => ss(e.issue)).length}
        .pages=${s}
        @clear=${() => this._fixes = /* @__PURE__ */ new Map()}
        @apply=${() => r(this, i, M).call(this)}
      ></wordsmith-fix-bar>
    `;
};
l.styles = [
  is,
  F`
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
  H("wordsmith-dashboard")
], l);
const vs = l;
export {
  l as WordsmithDashboardElement,
  vs as default
};
//# sourceMappingURL=dashboard.element-DNCX_41g.js.map
