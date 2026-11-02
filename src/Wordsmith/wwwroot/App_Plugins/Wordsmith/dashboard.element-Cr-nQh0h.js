import { LitElement as B, nothing as p, html as n, css as X, state as d, customElement as j } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as Y } from "@umbraco-cms/backoffice/element-api";
import { UmbModalToken as q, umbOpenModal as G } from "@umbraco-cms/backoffice/modal";
import { UMB_NOTIFICATION_CONTEXT as J } from "@umbraco-cms/backoffice/notification";
import { g as M, e as K, l as Q, a as Z, s as ss } from "./grammar-checker.client-B9mBlS1S.js";
import { g as es, a as ts } from "./ignored-words.client-BLRJJaxB.js";
import { f as is, w as as, a as rs } from "./issues-table.element-Aw_Ytzmr.js";
import { s as os, i as C, r as ns, t as I, a as ls } from "./fix-basket-DBfkszst.js";
import { w as cs } from "./scan-result.utils-COXQOHlq.js";
import { w as us } from "./wordsmith-styles-DOm0LlAo.js";
const hs = 5;
function ds(s, e = 0) {
  const t = e >= hs ? ` (${e}s)` : "";
  if (s?.state === "running" && s.total > 0) {
    const { completed: i, total: o } = s, h = Math.min(100, Math.round(i / o * 100));
    return i >= o ? { message: `Checked all ${o} text field${o === 1 ? "" : "s"} - saving the report...${t}`, percent: 100 } : { message: `Checking ${i} of ${o} text field${o === 1 ? "" : "s"}...${t}`, percent: h };
  }
  return s?.state === "complete" ? { message: `Saving the report...${t}`, percent: 100 } : { message: `Scanning content and saving report...${t}` };
}
function ps() {
  if (typeof crypto < "u" && typeof crypto.randomUUID == "function")
    return crypto.randomUUID();
  const s = new Uint8Array(16);
  crypto.getRandomValues(s), s[6] = s[6] & 15 | 64, s[8] = s[8] & 63 | 128;
  const e = Array.from(s, (t) => t.toString(16).padStart(2, "0")).join("");
  return `${e.slice(0, 8)}-${e.slice(8, 12)}-${e.slice(12, 16)}-${e.slice(16, 20)}-${e.slice(20)}`;
}
const gs = "Wordsmith.Modal.ApplyFixes", fs = new q(
  gs,
  { modal: { type: "sidebar", size: "large" } }
);
var _s = Object.defineProperty, ms = Object.getOwnPropertyDescriptor, P = (s) => {
  throw TypeError(s);
}, u = (s, e, t, i) => {
  for (var o = i > 1 ? void 0 : i ? ms(e, t) : e, h = s.length - 1, l; h >= 0; h--)
    (l = s[h]) && (o = (i ? l(e, t, o) : l(o)) || o);
  return i && o && _s(e, t, o), o;
}, R = (s, e, t) => e.has(s) || P("Cannot " + t), _ = (s, e, t) => (R(s, e, "read from private field"), t ? t.call(s) : e.get(s)), f = (s, e, t) => e.has(s) ? P("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(s) : e.set(s, t), r = (s, e, t) => (R(s, e, "access private method"), t), a, y, b, S, w, v, $, E, m, A, W, T, k, x, D, O, L, U, F, H, N, z, V;
let c = class extends Y(B) {
  constructor() {
    super(...arguments), f(this, a), this._rows = [], this._history = [], this._isLoading = !1, this._scanElapsedSeconds = 0, this._isHistoryLoading = !1, this._isExporting = !1, this._canIgnoreWords = !1, this._fixes = /* @__PURE__ */ new Map(), f(this, w, (s) => r(this, a, $).call(this, s, !1)), f(this, v, (s) => r(this, a, $).call(this, s, !0)), f(this, E, async (s, e) => {
      const t = s.currentTarget;
      t.state = "waiting", this._error = void 0;
      try {
        r(this, a, b).call(this, await M(e)), t.state = void 0, await this.updateComplete, this.shadowRoot?.getElementById("site-scan")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (i) {
        this._error = i instanceof Error ? i.message : "The report could not be opened.", t.state = "failed";
      }
    }), f(this, m, async (s) => {
      if (s) {
        this._error = void 0, this._isExporting = !0;
        try {
          const { blob: e, fileName: t } = await K(s), i = URL.createObjectURL(e), o = document.createElement("a");
          o.href = i, o.download = t, o.click(), URL.revokeObjectURL(i);
        } catch (e) {
          this._error = e instanceof Error ? e.message : "The report export failed.";
        } finally {
          this._isExporting = !1;
        }
      }
    });
  }
  connectedCallback() {
    super.connectedCallback(), r(this, a, S).call(this, !0), es().then((s) => this._canIgnoreWords = s.canManage).catch(() => {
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
            @click=${_(this, w)}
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
            @click=${() => _(this, m).call(this, this._result?.reportId)}
          >Export report</uui-button>
        </div>
        ${this._isLoading ? r(this, a, U).call(this) : p}
        ${this._error ? n`<p class="error-message">${this._error}</p>` : p}
        ${r(this, a, F).call(this)}
      </uui-box>

      ${r(this, a, H).call(this)}
      ${r(this, a, N).call(this)}
      ${r(this, a, z).call(this)}
      ${r(this, a, V).call(this)}
    `;
  }
};
a = /* @__PURE__ */ new WeakSet();
y = function(s) {
  this._result = s, this._rows = is(s), this._fixes = ns(this._rows, this._fixes);
};
b = function(s) {
  this._fixes = /* @__PURE__ */ new Map(), r(this, a, y).call(this, s);
};
S = async function(s) {
  this._isHistoryLoading = !0, this._historyError = void 0;
  try {
    this._history = await Q(), s && this._history.length > 0 && r(this, a, b).call(this, await M(this._history[0].reportId));
  } catch (e) {
    this._historyError = e instanceof Error ? e.message : "The report history failed to load.";
  } finally {
    this._isHistoryLoading = !1;
  }
};
w = /* @__PURE__ */ new WeakMap();
v = /* @__PURE__ */ new WeakMap();
$ = async function(s, e) {
  const t = s.currentTarget;
  t.state = "waiting", this._isLoading = !0, this._error = void 0, this._scanProgress = void 0, this._scanElapsedSeconds = 0;
  const i = ps(), o = Date.now();
  let h = !1;
  const l = setInterval(async () => {
    if (this._scanElapsedSeconds = Math.round((Date.now() - o) / 1e3), !h) {
      h = !0;
      try {
        this._scanProgress = await Z(i);
      } catch {
      } finally {
        h = !1;
      }
    }
  }, 1e3);
  try {
    r(this, a, b).call(this, await ss(i, e)), await r(this, a, S).call(this, !1), t.state = "success";
  } catch (g) {
    this._error = g instanceof Error ? g.message : "The scan failed.", t.state = "failed";
  } finally {
    clearInterval(l), this._isLoading = !1;
  }
};
E = /* @__PURE__ */ new WeakMap();
m = /* @__PURE__ */ new WeakMap();
A = async function(s) {
  this._error = void 0;
  try {
    await ts(s), this._result && r(this, a, y).call(this, cs(this._result, s));
  } catch (e) {
    this._error = e instanceof Error ? e.message : "The word could not be ignored.";
  }
};
W = function(s) {
  this._fixes = new Map(this._fixes).set(s.row.id, I(s.row, s.suggestion));
};
T = function(s) {
  const e = new Map(this._fixes);
  for (const t of s)
    e.set(t.row.id, I(t.row, t.suggestion));
  this._fixes = e;
};
k = function(s) {
  const e = new Map(this._fixes);
  e.delete(s), this._fixes = e;
};
x = async function(s, e) {
  (await this.getContext(J))?.peek(s, { data: { message: e } });
};
D = async function() {
  const s = [...this._fixes.values()];
  if (s.length === 0)
    return;
  const e = new Set(s.map((l) => l.pageId)), t = this._rows.filter((l) => e.has(l.pageId) && C(l.issue) && !this._fixes.has(l.id)).map((l) => I(l, ls(l.issue)[0]));
  let i;
  try {
    i = await G(this, fs, { data: { fixes: s, others: t } });
  } catch {
    return;
  }
  if (!i)
    return;
  for (const l of i.excludedIds)
    r(this, a, k).call(this, l);
  if (i.appliedIds.length > 0 && this._result) {
    const l = new Map(i.rebased.map((g) => [g.id, g.occurrenceIndex]));
    r(this, a, y).call(this, as(rs(this._result, l), new Set(i.appliedIds)));
  }
  const o = `${i.appliedIds.length} fix${i.appliedIds.length === 1 ? "" : "es"}`, h = `${i.savedPages} page${i.savedPages === 1 ? "" : "s"}`;
  i.failedPages.length > 0 ? r(this, a, x).call(this, "warning", `Applied ${o} to ${h}, but ${i.failedPages.length} page${i.failedPages.length === 1 ? "" : "s"} could not be updated.`) : i.appliedIds.length > 0 && r(this, a, x).call(this, "positive", `Applied ${o} to ${h}${i.publishedPages > 0 ? ` and published ${i.publishedPages}` : ""}. Run a new scan to refresh the report.`);
};
O = function() {
  return !!(this._result?.reportId && this._history[0]?.reportId === this._result.reportId);
};
L = function(s) {
  return new Intl.DateTimeFormat(void 0, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(s));
};
U = function() {
  const { message: s, percent: e } = ds(this._scanProgress, this._scanElapsedSeconds);
  return n`
      <div class="scan-progress" role="status" aria-live="polite">
        <p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>${s}</span></p>
        ${e !== void 0 ? n`<uui-progress-bar .progress=${e}></uui-progress-bar>` : p}
      </div>
    `;
};
F = function() {
  return this._result ? n`
      <div class="report-meta">
        <span>${r(this, a, O).call(this) ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt ? n`<span>Scanned ${r(this, a, L).call(this, this._result.createdAt)}</span>` : p}
        ${typeof this._result.nodesRechecked == "number" ? n`<span>Rechecked ${this._result.nodesRechecked} of ${this._result.totalNodesScanned} pages (those edited since the report before it); the rest are carried over.</span>` : p}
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
H = function() {
  return this._result?.warnings.length ? n`
      <uui-box headline="Warnings">
        <ul class="warnings">
          ${this._result.warnings.map((s) => n`<li>${s}</li>`)}
        </ul>
      </uui-box>
    ` : p;
};
N = function() {
  const s = this._result?.pages.length ?? 0;
  return n`
      <uui-box id="results" headline="Results" class="flush">
        ${this._result ? n`<div slot="header">${this._rows.length} issue${this._rows.length === 1 ? "" : "s"} across ${s} page${s === 1 ? "" : "s"}</div>` : p}
        ${this._result ? this._rows.length === 0 ? n`<p class="note">No spelling or grammar issues found in this report.</p>` : n`<wordsmith-issues-table
                show-page
                show-fixes
                ?can-ignore=${this._canIgnoreWords}
                .rows=${this._rows}
                .fixes=${new Map([...this._fixes].map(([e, t]) => [e, t.suggestion]))}
                @ignore-word=${(e) => r(this, a, A).call(this, e.detail)}
                @add-fix=${(e) => r(this, a, W).call(this, e.detail)}
                @add-fixes=${(e) => r(this, a, T).call(this, e.detail)}
                @remove-fix=${(e) => r(this, a, k).call(this, e.detail)}
              ></wordsmith-issues-table>` : n`<p class="note">Run a scan, or open a saved report below, to see the issues found.</p>`}
      </uui-box>
    `;
};
z = function() {
  return n`
      <uui-box id="history" headline="Report history" class="flush">
        ${this._isHistoryLoading ? n`<p class="note status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>` : p}
        ${this._historyError ? n`<p class="note error-message">${this._historyError}</p>` : p}
        ${this._history.length === 0 && !this._isHistoryLoading ? n`<p class="note">No saved reports yet. Run your first site scan to create one.</p>` : n`
              <uui-table aria-label="Saved scan reports">
                <uui-table-head>
                  <uui-table-head-cell>Scanned</uui-table-head-cell>
                  <uui-table-head-cell>Issues</uui-table-head-cell>
                  <uui-table-head-cell>Pages</uui-table-head-cell>
                  <uui-table-head-cell></uui-table-head-cell>
                </uui-table-head>
                ${this._history.map(
    (s) => n`
                    <uui-table-row class=${this._result?.reportId === s.reportId ? "active" : ""}>
                      <uui-table-cell>
                        <strong>${r(this, a, L).call(this, s.createdAt)}</strong>
                        ${this._result?.reportId === s.reportId ? n`<uui-tag look="secondary" compact>Viewing</uui-tag>` : p}
                      </uui-table-cell>
                      <uui-table-cell>${s.totalIssues}</uui-table-cell>
                      <uui-table-cell>${s.pageCount}</uui-table-cell>
                      <uui-table-cell>
                        <div class="actions">
                          <uui-button compact label="View report" look="secondary" @click=${(e) => _(this, E).call(this, e, s.reportId)}>View</uui-button>
                          <uui-button compact label="Export report" look="outline" @click=${() => _(this, m).call(this, s.reportId)}>Export</uui-button>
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
V = function() {
  if (this._fixes.size === 0)
    return p;
  const { fixes: s, pages: e } = os([...this._fixes.values()]);
  return n`
      <wordsmith-fix-bar
        .count=${s}
        .total=${this._rows.filter((t) => C(t.issue)).length}
        .pages=${e}
        @clear=${() => this._fixes = /* @__PURE__ */ new Map()}
        @apply=${() => r(this, a, D).call(this)}
      ></wordsmith-fix-bar>
    `;
};
c.styles = [
  us,
  X`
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
u([
  d()
], c.prototype, "_result", 2);
u([
  d()
], c.prototype, "_rows", 2);
u([
  d()
], c.prototype, "_history", 2);
u([
  d()
], c.prototype, "_error", 2);
u([
  d()
], c.prototype, "_historyError", 2);
u([
  d()
], c.prototype, "_isLoading", 2);
u([
  d()
], c.prototype, "_scanProgress", 2);
u([
  d()
], c.prototype, "_scanElapsedSeconds", 2);
u([
  d()
], c.prototype, "_isHistoryLoading", 2);
u([
  d()
], c.prototype, "_isExporting", 2);
u([
  d()
], c.prototype, "_canIgnoreWords", 2);
u([
  d()
], c.prototype, "_fixes", 2);
c = u([
  j("wordsmith-dashboard")
], c);
const Ls = c;
export {
  c as WordsmithDashboardElement,
  Ls as default
};
//# sourceMappingURL=dashboard.element-Cr-nQh0h.js.map
