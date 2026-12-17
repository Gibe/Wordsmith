import { LitElement as Y, nothing as u, html as n, css as q, state as d, customElement as Z } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as J } from "@umbraco-cms/backoffice/element-api";
import { UmbModalToken as K, umbOpenModal as Q } from "@umbraco-cms/backoffice/modal";
import { UMB_NOTIFICATION_CONTEXT as ss } from "@umbraco-cms/backoffice/notification";
import { g as ts, a as R, e as es, l as is, b as as, s as rs } from "./grammar-checker.client-BgEHqsnl.js";
import { g as os, a as ns } from "./ignored-words.client-BLRJJaxB.js";
import { p as ls, a as cs, f as hs, w as us, b as ds } from "./issues-table.element-CbpTYaSH.js";
import { s as ps, i as L, r as gs, t as S, a as fs } from "./fix-basket-DBfkszst.js";
import { w as _s } from "./section-path-D_QScgVu.js";
import { w as ms } from "./scan-result.utils-COXQOHlq.js";
import { w as ys } from "./wordsmith-styles-DOm0LlAo.js";
const bs = 5;
function ws(s, t = 0) {
  const e = t >= bs ? ` (${t}s)` : "";
  if (s?.state === "running" && s.total > 0) {
    const { completed: i, total: a } = s, p = Math.min(100, Math.round(i / a * 100));
    return i >= a ? { message: `Checked all ${a} text field${a === 1 ? "" : "s"} - saving the report...${e}`, percent: 100 } : { message: `Checking ${i} of ${a} text field${a === 1 ? "" : "s"}...${e}`, percent: p };
  }
  return s?.state === "complete" ? { message: `Saving the report...${e}`, percent: 100 } : { message: `Scanning content and saving report...${e}` };
}
function $s() {
  if (typeof crypto < "u" && typeof crypto.randomUUID == "function")
    return crypto.randomUUID();
  const s = new Uint8Array(16);
  crypto.getRandomValues(s), s[6] = s[6] & 15 | 64, s[8] = s[8] & 63 | 128;
  const t = Array.from(s, (e) => e.toString(16).padStart(2, "0")).join("");
  return `${t.slice(0, 8)}-${t.slice(8, 12)}-${t.slice(12, 16)}-${t.slice(16, 20)}-${t.slice(20)}`;
}
const vs = "Wordsmith.Modal.ApplyFixes", xs = new K(
  vs,
  { modal: { type: "sidebar", size: "large" } }
);
var Is = Object.defineProperty, Ss = Object.getOwnPropertyDescriptor, A = (s) => {
  throw TypeError(s);
}, h = (s, t, e, i) => {
  for (var a = i > 1 ? void 0 : i ? Ss(t, e) : t, p = s.length - 1, c; p >= 0; p--)
    (c = s[p]) && (a = (i ? c(t, e, a) : c(a)) || a);
  return i && a && Is(t, e, a), a;
}, T = (s, t, e) => t.has(s) || A("Cannot " + e), _ = (s, t, e) => (T(s, t, "read from private field"), e ? e.call(s) : t.get(s)), f = (s, t, e) => t.has(s) ? A("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(s) : t.set(s, e), o = (s, t, e) => (T(s, t, "access private method"), e), r, b, w, k, $, v, x, E, y, W, H, D, P, I, U, F, C, z, N, V, M, O, B, G, j, X;
const m = 10;
let l = class extends J(Y) {
  constructor() {
    super(...arguments), f(this, r), this._rows = [], this._history = [], this._isLoading = !1, this._scanElapsedSeconds = 0, this._isHistoryLoading = !1, this._isExporting = !1, this._canIgnoreWords = !1, this._fixes = /* @__PURE__ */ new Map(), this._resultsOpen = !0, this._historyOpen = !1, this._historyPage = 1, f(this, $, (s) => o(this, r, x).call(this, s, !1)), f(this, v, (s) => o(this, r, x).call(this, s, !0)), f(this, E, async (s, t) => {
      const e = s.currentTarget;
      e.state = "waiting", this._error = void 0;
      try {
        o(this, r, w).call(this, await R(t)), e.state = void 0, await this.updateComplete, this.shadowRoot?.getElementById("site-scan")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (i) {
        this._error = i instanceof Error ? i.message : "The report could not be opened.", e.state = "failed";
      }
    }), f(this, y, async (s) => {
      if (s) {
        this._error = void 0, this._isExporting = !0;
        try {
          const { blob: t, fileName: e } = await es(s), i = URL.createObjectURL(t), a = document.createElement("a");
          a.href = i, a.download = e, a.click(), URL.revokeObjectURL(i);
        } catch (t) {
          this._error = t instanceof Error ? t.message : "The report export failed.";
        } finally {
          this._isExporting = !1;
        }
      }
    });
  }
  connectedCallback() {
    super.connectedCallback(), o(this, r, k).call(this, !0), ts().then((s) => this._grammarConfigured = s.configured).catch(() => {
    }), os().then((s) => this._canIgnoreWords = s.canManage).catch(() => {
    });
  }
  render() {
    return n`
      <uui-box id="site-scan" headline="Site Content Scan">
        <div slot="header">Spelling (Hunspell) and grammar/style (Umbraco.AI) review, with saved reporting</div>
        <div class="actions">
          <uui-button
            label="Scan site"
            color="default"
            look="primary"
            state=${this._isLoading ? "waiting" : void 0}
            ?disabled=${this._isLoading}
            @click=${_(this, $)}
          >Scan Site</uui-button>
          <uui-button
            label="Scan only pages changed since the last scan"
            look="secondary"
            title="Checks only pages edited since the latest report, so it's much quicker and uses fewer AI calls. Use Scan Site after changing your style guide or AI profile."
            ?disabled=${this._isLoading || this._history.length === 0}
            @click=${_(this, v)}
          >Scan changes</uui-button>
          <uui-button
            label="Export report"
            look="secondary"
            ?disabled=${!this._result?.reportId || this._isExporting}
            @click=${() => _(this, y).call(this, this._result?.reportId)}
          >Export report</uui-button>
        </div>
        ${this._grammarConfigured === !1 ? n`<p class="status-message">Grammar and style checking is off, so scans check spelling only. <a href=${`${_s(location.pathname)}/workspace/wordsmith-settings`}>Settings</a> shows how to turn it on.</p>` : u}
        ${this._isLoading ? o(this, r, z).call(this) : u}
        ${this._error ? n`<p class="error-message">${this._error}</p>` : u}
        ${o(this, r, N).call(this)}
      </uui-box>

      ${o(this, r, V).call(this)}
      ${o(this, r, B).call(this)}
      ${o(this, r, G).call(this)}
      ${o(this, r, X).call(this)}
    `;
  }
};
r = /* @__PURE__ */ new WeakSet();
b = function(s) {
  this._result = s, this._rows = hs(s), this._fixes = gs(this._rows, this._fixes);
};
w = function(s) {
  this._fixes = /* @__PURE__ */ new Map(), o(this, r, b).call(this, s);
};
k = async function(s) {
  this._isHistoryLoading = !0, this._historyError = void 0;
  try {
    this._history = await is(), this._historyPage = 1, s && this._history.length > 0 && o(this, r, w).call(this, await R(this._history[0].reportId));
  } catch (t) {
    this._historyError = t instanceof Error ? t.message : "The report history failed to load.";
  } finally {
    this._isHistoryLoading = !1;
  }
};
$ = /* @__PURE__ */ new WeakMap();
v = /* @__PURE__ */ new WeakMap();
x = async function(s, t) {
  const e = s.currentTarget;
  e.state = "waiting", this._isLoading = !0, this._error = void 0, this._scanProgress = void 0, this._scanElapsedSeconds = 0;
  const i = $s(), a = Date.now();
  let p = !1;
  const c = setInterval(async () => {
    if (this._scanElapsedSeconds = Math.round((Date.now() - a) / 1e3), !p) {
      p = !0;
      try {
        this._scanProgress = await as(i);
      } catch {
      } finally {
        p = !1;
      }
    }
  }, 1e3);
  try {
    o(this, r, w).call(this, await rs(i, t)), await o(this, r, k).call(this, !1), e.state = "success";
  } catch (g) {
    this._error = g instanceof Error ? g.message : "The scan failed.", e.state = "failed";
  } finally {
    clearInterval(c), this._isLoading = !1;
  }
};
E = /* @__PURE__ */ new WeakMap();
y = /* @__PURE__ */ new WeakMap();
W = async function(s) {
  this._error = void 0;
  try {
    await ns(s), this._result && o(this, r, b).call(this, ms(this._result, s));
  } catch (t) {
    this._error = t instanceof Error ? t.message : "The word could not be ignored.";
  }
};
H = function(s) {
  this._fixes = new Map(this._fixes).set(s.row.id, S(s.row, s.suggestion));
};
D = function(s) {
  const t = new Map(this._fixes);
  for (const e of s)
    t.set(e.row.id, S(e.row, e.suggestion));
  this._fixes = t;
};
P = function(s) {
  const t = new Map(this._fixes);
  t.delete(s), this._fixes = t;
};
I = async function(s, t) {
  (await this.getContext(ss))?.peek(s, { data: { message: t } });
};
U = async function() {
  const s = [...this._fixes.values()];
  if (s.length === 0)
    return;
  const t = new Set(s.map((c) => c.pageId)), e = this._rows.filter((c) => t.has(c.pageId) && L(c.issue) && !this._fixes.has(c.id)).map((c) => S(c, fs(c.issue)[0]));
  let i;
  try {
    i = await Q(this, xs, { data: { fixes: s, others: e } });
  } catch {
    return;
  }
  if (!i)
    return;
  for (const c of i.excludedIds)
    o(this, r, P).call(this, c);
  if (i.appliedIds.length > 0 && this._result) {
    const c = new Map(i.rebased.map((g) => [g.id, g.occurrenceIndex]));
    o(this, r, b).call(this, us(ds(this._result, c), new Set(i.appliedIds)));
  }
  const a = `${i.appliedIds.length} fix${i.appliedIds.length === 1 ? "" : "es"}`, p = `${i.savedPages} page${i.savedPages === 1 ? "" : "s"}`;
  i.failedPages.length > 0 ? o(this, r, I).call(this, "warning", `Applied ${a} to ${p}, but ${i.failedPages.length} page${i.failedPages.length === 1 ? "" : "s"} could not be updated.`) : i.appliedIds.length > 0 && o(this, r, I).call(this, "positive", `Applied ${a} to ${p}${i.publishedPages > 0 ? ` and published ${i.publishedPages}` : ""}. Run a new scan to refresh the report.`);
};
F = function() {
  return !!(this._result?.reportId && this._history[0]?.reportId === this._result.reportId);
};
C = function(s) {
  return new Intl.DateTimeFormat(void 0, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(s));
};
z = function() {
  const { message: s, percent: t } = ws(this._scanProgress, this._scanElapsedSeconds);
  return n`
      <div class="scan-progress" role="status" aria-live="polite">
        <p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>${s}</span></p>
        ${t !== void 0 ? n`<uui-progress-bar .progress=${t}></uui-progress-bar>` : u}
      </div>
    `;
};
N = function() {
  return this._result ? n`
      <div class="report-meta">
        <span>${o(this, r, F).call(this) ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt ? n`<span>Scanned ${o(this, r, C).call(this, this._result.createdAt)}</span>` : u}
        ${typeof this._result.nodesRechecked == "number" ? n`<span>Rechecked ${this._result.nodesRechecked} of ${this._result.totalNodesScanned} pages (those edited since the report before it); the rest are carried over.</span>` : u}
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
    ` : n`<p class="status-message">Run a scan to review spelling and grammar issues across your site.</p>`;
};
V = function() {
  return this._result?.warnings.length ? n`<wordsmith-warnings .warnings=${this._result.warnings}></wordsmith-warnings>` : u;
};
M = function(s, t) {
  const e = s.currentTarget;
  s.composedPath().some((a) => a instanceof HTMLElement && a.id === "header" && a.getRootNode() === e.shadowRoot) && t();
};
O = function(s, t) {
  return n`<uui-button
      slot="header-actions"
      compact
      look="default"
      label=${`${s ? "Collapse" : "Expand"} ${t}`}
      aria-expanded=${s ? "true" : "false"}
    ><uui-icon name=${s ? "icon-navigation-up" : "icon-navigation-down"}></uui-icon></uui-button>`;
};
B = function() {
  const s = this._result?.pages.length ?? 0;
  return n`
      <uui-box id="results" headline="Results" class="flush collapsible" @click=${(t) => o(this, r, M).call(this, t, () => this._resultsOpen = !this._resultsOpen)}>
        ${this._result ? n`<div slot="header">${this._rows.length} issue${this._rows.length === 1 ? "" : "s"} across ${s} page${s === 1 ? "" : "s"}</div>` : u}
        ${o(this, r, O).call(this, this._resultsOpen, "results")}
        ${this._resultsOpen ? this._result ? this._rows.length === 0 ? n`<p class="note">No spelling or grammar issues found in this report.</p>` : n`<wordsmith-issues-table
                show-page
                show-fixes
                ?can-ignore=${this._canIgnoreWords}
                .rows=${this._rows}
                .fixes=${new Map([...this._fixes].map(([t, e]) => [t, e.suggestion]))}
                @ignore-word=${(t) => o(this, r, W).call(this, t.detail)}
                @add-fix=${(t) => o(this, r, H).call(this, t.detail)}
                @add-fixes=${(t) => o(this, r, D).call(this, t.detail)}
                @remove-fix=${(t) => o(this, r, P).call(this, t.detail)}
              ></wordsmith-issues-table>` : n`<p class="note">Run a scan, or open a saved report below, to see the issues found.</p>` : u}
      </uui-box>
    `;
};
G = function() {
  const s = ls(this._history.length, m), t = Math.min(this._historyPage, s), e = (t - 1) * m + 1, i = Math.min(t * m, this._history.length);
  return n`
      <uui-box id="history" headline="Report history" class="flush collapsible" @click=${(a) => o(this, r, M).call(this, a, () => this._historyOpen = !this._historyOpen)}>
        ${this._history.length > 0 ? n`<div slot="header">${this._history.length} saved report${this._history.length === 1 ? "" : "s"}</div>` : u}
        ${o(this, r, O).call(this, this._historyOpen, "report history")}
        ${this._historyOpen ? o(this, r, j).call(this, t, s, e, i) : u}
      </uui-box>
    `;
};
j = function(s, t, e, i) {
  return n`
      ${this._isHistoryLoading ? n`<p class="note status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>` : u}
      ${this._historyError ? n`<p class="note error-message">${this._historyError}</p>` : u}
      ${this._history.length === 0 && !this._isHistoryLoading ? n`<p class="note">No saved reports yet. Run your first site scan to create one.</p>` : n`
            <uui-table aria-label="Saved scan reports">
              <uui-table-head>
                <uui-table-head-cell>Scanned</uui-table-head-cell>
                <uui-table-head-cell>Issues</uui-table-head-cell>
                <uui-table-head-cell>Pages</uui-table-head-cell>
                <uui-table-head-cell></uui-table-head-cell>
              </uui-table-head>
              ${cs(this._history, s, m).map(
    (a) => n`
                  <uui-table-row class=${this._result?.reportId === a.reportId ? "active" : ""}>
                    <uui-table-cell>
                      <strong>${o(this, r, C).call(this, a.createdAt)}</strong>
                      ${this._result?.reportId === a.reportId ? n`<uui-tag look="secondary" compact>Viewing</uui-tag>` : u}
                    </uui-table-cell>
                    <uui-table-cell>${a.totalIssues}</uui-table-cell>
                    <uui-table-cell>${a.pageCount}</uui-table-cell>
                    <uui-table-cell>
                      <div class="actions">
                        <uui-button compact label="View report" look="secondary" @click=${(p) => _(this, E).call(this, p, a.reportId)}>View</uui-button>
                        <uui-button compact label="Export report" look="outline" @click=${() => _(this, y).call(this, a.reportId)}>Export</uui-button>
                      </div>
                    </uui-table-cell>
                  </uui-table-row>
                `
  )}
            </uui-table>
            ${t > 1 ? n`
                  <div class="pagination">
                    <span>Showing ${e}-${i} of ${this._history.length} reports</span>
                    <uui-pagination .total=${t} .current=${s} @change=${(a) => this._historyPage = a.target.current}></uui-pagination>
                  </div>
                ` : u}
          `}
    `;
};
X = function() {
  if (this._fixes.size === 0)
    return u;
  const { fixes: s, pages: t } = ps([...this._fixes.values()]);
  return n`
      <wordsmith-fix-bar
        .count=${s}
        .total=${this._rows.filter((e) => L(e.issue)).length}
        .pages=${t}
        @clear=${() => this._fixes = /* @__PURE__ */ new Map()}
        @apply=${() => o(this, r, U).call(this)}
      ></wordsmith-fix-bar>
    `;
};
l.styles = [
  ys,
  q`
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

      /* The whole header opens and closes the box, so it looks clickable; what is inside the box doesn't. */
      uui-box.collapsible {
        cursor: pointer;
      }

      uui-box.collapsible > :not([slot]) {
        cursor: auto;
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

      wordsmith-warnings {
        margin: var(--uui-size-layout-1) 0;
      }

      .pagination {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: var(--uui-size-space-3, 8px);
        padding: var(--uui-size-space-4, 12px) var(--uui-size-space-5, 16px);
      }

      uui-table-row.active {
        background: var(--uui-color-surface-alt, #f3f5f7);
      }

      uui-table-cell uui-tag {
        margin-left: var(--uui-size-space-2, 6px);
      }
    `
];
h([
  d()
], l.prototype, "_result", 2);
h([
  d()
], l.prototype, "_rows", 2);
h([
  d()
], l.prototype, "_history", 2);
h([
  d()
], l.prototype, "_error", 2);
h([
  d()
], l.prototype, "_historyError", 2);
h([
  d()
], l.prototype, "_isLoading", 2);
h([
  d()
], l.prototype, "_scanProgress", 2);
h([
  d()
], l.prototype, "_scanElapsedSeconds", 2);
h([
  d()
], l.prototype, "_isHistoryLoading", 2);
h([
  d()
], l.prototype, "_isExporting", 2);
h([
  d()
], l.prototype, "_canIgnoreWords", 2);
h([
  d()
], l.prototype, "_grammarConfigured", 2);
h([
  d()
], l.prototype, "_fixes", 2);
h([
  d()
], l.prototype, "_resultsOpen", 2);
h([
  d()
], l.prototype, "_historyOpen", 2);
h([
  d()
], l.prototype, "_historyPage", 2);
l = h([
  Z("wordsmith-dashboard")
], l);
const Hs = l;
export {
  l as WordsmithDashboardElement,
  Hs as default
};
//# sourceMappingURL=dashboard.element-Cjc0DkD0.js.map
