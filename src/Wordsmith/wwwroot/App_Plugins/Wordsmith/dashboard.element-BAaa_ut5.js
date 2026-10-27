import { LitElement as V, nothing as h, html as r, css as B, state as u, customElement as X } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as j } from "@umbraco-cms/backoffice/element-api";
import { UmbModalToken as Y, umbOpenModal as q } from "@umbraco-cms/backoffice/modal";
import { UMB_NOTIFICATION_CONTEXT as G } from "@umbraco-cms/backoffice/notification";
import { g as L, e as J, l as K, a as Q, s as Z } from "./grammar-checker.client-B9mBlS1S.js";
import { g as ss, a as ts } from "./ignored-words.client-BLRJJaxB.js";
import { f as es, w as is } from "./issues-table.element-AxCREsGS.js";
import { s as as, i as rs, t as M } from "./fix-basket-BVviR5hL.js";
import { w as os } from "./scan-result.utils-COXQOHlq.js";
import { w as ns } from "./wordsmith-styles-DOm0LlAo.js";
const ls = 5;
function cs(t, s = 0) {
  const e = s >= ls ? ` (${s}s)` : "";
  if (t?.state === "running" && t.total > 0) {
    const { completed: n, total: o } = t, d = Math.min(100, Math.round(n / o * 100));
    return n >= o ? { message: `Checked all ${o} text field${o === 1 ? "" : "s"} - saving the report...${e}`, percent: 100 } : { message: `Checking ${n} of ${o} text field${o === 1 ? "" : "s"}...${e}`, percent: d };
  }
  return t?.state === "complete" ? { message: `Saving the report...${e}`, percent: 100 } : { message: `Scanning content and saving report...${e}` };
}
function us() {
  if (typeof crypto < "u" && typeof crypto.randomUUID == "function")
    return crypto.randomUUID();
  const t = new Uint8Array(16);
  crypto.getRandomValues(t), t[6] = t[6] & 15 | 64, t[8] = t[8] & 63 | 128;
  const s = Array.from(t, (e) => e.toString(16).padStart(2, "0")).join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}
const hs = "Wordsmith.Modal.ApplyFixes", ds = new Y(
  hs,
  { modal: { type: "sidebar", size: "large" } }
);
var ps = Object.defineProperty, gs = Object.getOwnPropertyDescriptor, P = (t) => {
  throw TypeError(t);
}, c = (t, s, e, n) => {
  for (var o = n > 1 ? void 0 : n ? gs(s, e) : s, d = t.length - 1, p; d >= 0; d--)
    (p = t[d]) && (o = (n ? p(s, e, o) : p(o)) || o);
  return n && o && ps(s, e, o), o;
}, R = (t, s, e) => s.has(t) || P("Cannot " + e), f = (t, s, e) => (R(t, s, "read from private field"), e ? e.call(t) : s.get(t)), g = (t, s, e) => s.has(t) ? P("Cannot add the same private member more than once") : s instanceof WeakSet ? s.add(t) : s.set(t, e), a = (t, s, e) => (R(t, s, "access private method"), e), i, m, y, x, b, w, v, I, _, A, C, W, S, $, T, D, E, U, O, F, H, N, z;
let l = class extends j(V) {
  constructor() {
    super(...arguments), g(this, i), this._rows = [], this._history = [], this._isLoading = !1, this._scanElapsedSeconds = 0, this._isHistoryLoading = !1, this._isExporting = !1, this._canIgnoreWords = !1, this._fixes = /* @__PURE__ */ new Map(), g(this, b, (t) => a(this, i, v).call(this, t, !1)), g(this, w, (t) => a(this, i, v).call(this, t, !0)), g(this, I, async (t, s) => {
      const e = t.currentTarget;
      e.state = "waiting", this._error = void 0;
      try {
        a(this, i, y).call(this, await L(s)), e.state = void 0, await this.updateComplete, this.shadowRoot?.getElementById("site-scan")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (n) {
        this._error = n instanceof Error ? n.message : "The report could not be opened.", e.state = "failed";
      }
    }), g(this, _, async (t) => {
      if (t) {
        this._error = void 0, this._isExporting = !0;
        try {
          const { blob: s, fileName: e } = await J(t), n = URL.createObjectURL(s), o = document.createElement("a");
          o.href = n, o.download = e, o.click(), URL.revokeObjectURL(n);
        } catch (s) {
          this._error = s instanceof Error ? s.message : "The report export failed.";
        } finally {
          this._isExporting = !1;
        }
      }
    });
  }
  connectedCallback() {
    super.connectedCallback(), a(this, i, x).call(this, !0), ss().then((t) => this._canIgnoreWords = t.canManage).catch(() => {
    });
  }
  render() {
    return r`
      <uui-box id="site-scan" headline="Site Content Scan">
        <div slot="header">Spelling (Hunspell) and grammar/style (Umbraco.AI) review, with saved reporting</div>
        <div class="actions">
          <uui-button
            label="Scan site"
            color="default"
            look="primary"
            state=${this._isLoading ? "waiting" : void 0}
            ?disabled=${this._isLoading}
            @click=${f(this, b)}
          >Scan Site</uui-button>
          <uui-button
            label="Scan only pages changed since the last scan"
            look="secondary"
            title="Checks only pages edited since the latest report, so it's much quicker and uses fewer AI calls. Use Scan Site after changing your style guide or AI profile."
            ?disabled=${this._isLoading || this._history.length === 0}
            @click=${f(this, w)}
          >Scan changes</uui-button>
          <uui-button
            label="Export report"
            look="secondary"
            ?disabled=${!this._result?.reportId || this._isExporting}
            @click=${() => f(this, _).call(this, this._result?.reportId)}
          >Export report</uui-button>
        </div>
        ${this._isLoading ? a(this, i, U).call(this) : h}
        ${this._error ? r`<p class="error-message">${this._error}</p>` : h}
        ${a(this, i, O).call(this)}
      </uui-box>

      ${a(this, i, F).call(this)}
      ${a(this, i, H).call(this)}
      ${a(this, i, N).call(this)}
      ${a(this, i, z).call(this)}
    `;
  }
};
i = /* @__PURE__ */ new WeakSet();
m = function(t) {
  this._result = t, this._rows = es(t);
  const s = new Set(this._rows.map((e) => e.id));
  [...this._fixes.keys()].some((e) => !s.has(e)) && (this._fixes = new Map([...this._fixes].filter(([e]) => s.has(e))));
};
y = function(t) {
  this._fixes = /* @__PURE__ */ new Map(), a(this, i, m).call(this, t);
};
x = async function(t) {
  this._isHistoryLoading = !0, this._historyError = void 0;
  try {
    this._history = await K(), t && this._history.length > 0 && a(this, i, y).call(this, await L(this._history[0].reportId));
  } catch (s) {
    this._historyError = s instanceof Error ? s.message : "The report history failed to load.";
  } finally {
    this._isHistoryLoading = !1;
  }
};
b = /* @__PURE__ */ new WeakMap();
w = /* @__PURE__ */ new WeakMap();
v = async function(t, s) {
  const e = t.currentTarget;
  e.state = "waiting", this._isLoading = !0, this._error = void 0, this._scanProgress = void 0, this._scanElapsedSeconds = 0;
  const n = us(), o = Date.now();
  let d = !1;
  const p = setInterval(async () => {
    if (this._scanElapsedSeconds = Math.round((Date.now() - o) / 1e3), !d) {
      d = !0;
      try {
        this._scanProgress = await Q(n);
      } catch {
      } finally {
        d = !1;
      }
    }
  }, 1e3);
  try {
    a(this, i, y).call(this, await Z(n, s)), await a(this, i, x).call(this, !1), e.state = "success";
  } catch (k) {
    this._error = k instanceof Error ? k.message : "The scan failed.", e.state = "failed";
  } finally {
    clearInterval(p), this._isLoading = !1;
  }
};
I = /* @__PURE__ */ new WeakMap();
_ = /* @__PURE__ */ new WeakMap();
A = async function(t) {
  this._error = void 0;
  try {
    await ts(t), this._result && a(this, i, m).call(this, os(this._result, t));
  } catch (s) {
    this._error = s instanceof Error ? s.message : "The word could not be ignored.";
  }
};
C = function(t) {
  this._fixes = new Map(this._fixes).set(t.row.id, M(t.row, t.suggestion));
};
W = function(t) {
  const s = new Map(this._fixes);
  for (const e of t)
    s.set(e.row.id, M(e.row, e.suggestion));
  this._fixes = s;
};
S = function(t) {
  const s = new Map(this._fixes);
  s.delete(t), this._fixes = s;
};
$ = async function(t, s) {
  (await this.getContext(G))?.peek(t, { data: { message: s } });
};
T = async function() {
  const t = [...this._fixes.values()];
  if (t.length === 0)
    return;
  let s;
  try {
    s = await q(this, ds, { data: { fixes: t } });
  } catch {
    return;
  }
  if (!s)
    return;
  for (const o of s.excludedIds)
    a(this, i, S).call(this, o);
  s.appliedIds.length > 0 && this._result && a(this, i, m).call(this, is(this._result, new Set(s.appliedIds)));
  const e = `${s.appliedIds.length} fix${s.appliedIds.length === 1 ? "" : "es"}`, n = `${s.savedPages} page${s.savedPages === 1 ? "" : "s"}`;
  s.failedPages.length > 0 ? a(this, i, $).call(this, "warning", `Applied ${e} to ${n}, but ${s.failedPages.length} page${s.failedPages.length === 1 ? "" : "s"} could not be updated.`) : s.appliedIds.length > 0 && a(this, i, $).call(this, "positive", `Applied ${e} to ${n}${s.publishedPages > 0 ? ` and published ${s.publishedPages}` : ""}. Run a new scan to refresh the report.`);
};
D = function() {
  return !!(this._result?.reportId && this._history[0]?.reportId === this._result.reportId);
};
E = function(t) {
  return new Intl.DateTimeFormat(void 0, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(t));
};
U = function() {
  const { message: t, percent: s } = cs(this._scanProgress, this._scanElapsedSeconds);
  return r`
      <div class="scan-progress" role="status" aria-live="polite">
        <p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>${t}</span></p>
        ${s !== void 0 ? r`<uui-progress-bar .progress=${s}></uui-progress-bar>` : h}
      </div>
    `;
};
O = function() {
  return this._result ? r`
      <div class="report-meta">
        <span>${a(this, i, D).call(this) ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt ? r`<span>Scanned ${a(this, i, E).call(this, this._result.createdAt)}</span>` : h}
        ${typeof this._result.nodesRechecked == "number" ? r`<span>Rechecked ${this._result.nodesRechecked} of ${this._result.totalNodesScanned} pages (those edited since the report before it); the rest are carried over.</span>` : h}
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
    ` : r`<p class="status-message">Run a scan to review spelling and grammar issues across your site.</p>`;
};
F = function() {
  return this._result?.warnings.length ? r`
      <uui-box headline="Warnings">
        <ul class="warnings">
          ${this._result.warnings.map((t) => r`<li>${t}</li>`)}
        </ul>
      </uui-box>
    ` : h;
};
H = function() {
  const t = this._result?.pages.length ?? 0;
  return r`
      <uui-box id="results" headline="Results" class="flush">
        ${this._result ? r`<div slot="header">${this._rows.length} issue${this._rows.length === 1 ? "" : "s"} across ${t} page${t === 1 ? "" : "s"}</div>` : h}
        ${this._result ? this._rows.length === 0 ? r`<p class="note">No spelling or grammar issues found in this report.</p>` : r`<wordsmith-issues-table
                show-page
                show-fixes
                ?can-ignore=${this._canIgnoreWords}
                .rows=${this._rows}
                .fixes=${new Map([...this._fixes].map(([s, e]) => [s, e.suggestion]))}
                @ignore-word=${(s) => a(this, i, A).call(this, s.detail)}
                @add-fix=${(s) => a(this, i, C).call(this, s.detail)}
                @add-fixes=${(s) => a(this, i, W).call(this, s.detail)}
                @remove-fix=${(s) => a(this, i, S).call(this, s.detail)}
              ></wordsmith-issues-table>` : r`<p class="note">Run a scan, or open a saved report below, to see the issues found.</p>`}
      </uui-box>
    `;
};
N = function() {
  return r`
      <uui-box id="history" headline="Report history" class="flush">
        ${this._isHistoryLoading ? r`<p class="note status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>` : h}
        ${this._historyError ? r`<p class="note error-message">${this._historyError}</p>` : h}
        ${this._history.length === 0 && !this._isHistoryLoading ? r`<p class="note">No saved reports yet. Run your first site scan to create one.</p>` : r`
              <uui-table aria-label="Saved scan reports">
                <uui-table-head>
                  <uui-table-head-cell>Scanned</uui-table-head-cell>
                  <uui-table-head-cell>Issues</uui-table-head-cell>
                  <uui-table-head-cell>Pages</uui-table-head-cell>
                  <uui-table-head-cell></uui-table-head-cell>
                </uui-table-head>
                ${this._history.map(
    (t) => r`
                    <uui-table-row class=${this._result?.reportId === t.reportId ? "active" : ""}>
                      <uui-table-cell>
                        <strong>${a(this, i, E).call(this, t.createdAt)}</strong>
                        ${this._result?.reportId === t.reportId ? r`<uui-tag look="secondary" compact>Viewing</uui-tag>` : h}
                      </uui-table-cell>
                      <uui-table-cell>${t.totalIssues}</uui-table-cell>
                      <uui-table-cell>${t.pageCount}</uui-table-cell>
                      <uui-table-cell>
                        <div class="actions">
                          <uui-button compact label="View report" look="secondary" @click=${(s) => f(this, I).call(this, s, t.reportId)}>View</uui-button>
                          <uui-button compact label="Export report" look="outline" @click=${() => f(this, _).call(this, t.reportId)}>Export</uui-button>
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
z = function() {
  if (this._fixes.size === 0)
    return h;
  const { fixes: t, pages: s } = as([...this._fixes.values()]);
  return r`
      <wordsmith-fix-bar
        .count=${t}
        .total=${this._rows.filter((e) => rs(e.issue)).length}
        .pages=${s}
        @clear=${() => this._fixes = /* @__PURE__ */ new Map()}
        @apply=${() => a(this, i, T).call(this)}
      ></wordsmith-fix-bar>
    `;
};
l.styles = [
  ns,
  B`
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
  X("wordsmith-dashboard")
], l);
const Ss = l;
export {
  l as WordsmithDashboardElement,
  Ss as default
};
//# sourceMappingURL=dashboard.element-BAaa_ut5.js.map
