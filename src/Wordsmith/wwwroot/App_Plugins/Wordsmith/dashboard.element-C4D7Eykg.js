import { LitElement as P, nothing as d, html as a, css as U, state as u, customElement as D } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as T } from "@umbraco-cms/backoffice/element-api";
import { g as A, s as H, a as $, e as M, l as O, w as V } from "./wordsmith-styles-BCo4Vcgo.js";
import { g as z, a as N } from "./ignored-words.client-BLRJJaxB.js";
import { f as j } from "./issues-table.element-DN_S--Hm.js";
import { w as B } from "./scan-result.utils-COXQOHlq.js";
const F = 5;
function G(t, s = 0) {
  const e = s >= F ? ` (${s}s)` : "";
  if (t?.state === "running" && t.total > 0) {
    const { completed: o, total: r } = t, h = Math.min(100, Math.round(o / r * 100));
    return o >= r ? { message: `Checked all ${r} text field${r === 1 ? "" : "s"} - saving the report...${e}`, percent: 100 } : { message: `Checking ${o} of ${r} text field${r === 1 ? "" : "s"}...${e}`, percent: h };
  }
  return t?.state === "complete" ? { message: `Saving the report...${e}`, percent: 100 } : { message: `Scanning content and saving report...${e}` };
}
function q() {
  if (typeof crypto < "u" && typeof crypto.randomUUID == "function")
    return crypto.randomUUID();
  const t = new Uint8Array(16);
  crypto.getRandomValues(t), t[6] = t[6] & 15 | 64, t[8] = t[8] & 63 | 128;
  const s = Array.from(t, (e) => e.toString(16).padStart(2, "0")).join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}
var J = Object.defineProperty, K = Object.getOwnPropertyDescriptor, x = (t) => {
  throw TypeError(t);
}, c = (t, s, e, o) => {
  for (var r = o > 1 ? void 0 : o ? K(s, e) : s, h = t.length - 1, p; h >= 0; h--)
    (p = t[h]) && (r = (o ? p(s, e, r) : p(r)) || r);
  return o && r && J(s, e, r), r;
}, E = (t, s, e) => s.has(t) || x("Cannot " + e), m = (t, s, e) => (E(t, s, "read from private field"), e ? e.call(t) : s.get(t)), _ = (t, s, e) => s.has(t) ? x("Cannot add the same private member more than once") : s instanceof WeakSet ? s.add(t) : s.set(t, e), n = (t, s, e) => (E(t, s, "access private method"), e), i, g, y, b, v, f, I, S, w, k, L, R, W, C;
let l = class extends T(P) {
  constructor() {
    super(...arguments), _(this, i), this._rows = [], this._history = [], this._isLoading = !1, this._scanElapsedSeconds = 0, this._isHistoryLoading = !1, this._isExporting = !1, this._canIgnoreWords = !1, _(this, b, async (t) => {
      const s = t.currentTarget;
      s.state = "waiting", this._isLoading = !0, this._error = void 0, this._scanProgress = void 0, this._scanElapsedSeconds = 0;
      const e = q(), o = Date.now();
      let r = !1;
      const h = setInterval(async () => {
        if (this._scanElapsedSeconds = Math.round((Date.now() - o) / 1e3), !r) {
          r = !0;
          try {
            this._scanProgress = await A(e);
          } catch {
          } finally {
            r = !1;
          }
        }
      }, 1e3);
      try {
        n(this, i, g).call(this, await H(e)), await n(this, i, y).call(this, !1), s.state = "success";
      } catch (p) {
        this._error = p instanceof Error ? p.message : "The scan failed.", s.state = "failed";
      } finally {
        clearInterval(h), this._isLoading = !1;
      }
    }), _(this, v, async (t, s) => {
      const e = t.currentTarget;
      e.state = "waiting", this._error = void 0;
      try {
        n(this, i, g).call(this, await $(s)), e.state = void 0, await this.updateComplete, this.shadowRoot?.getElementById("site-scan")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (o) {
        this._error = o instanceof Error ? o.message : "The report could not be opened.", e.state = "failed";
      }
    }), _(this, f, async (t) => {
      if (t) {
        this._error = void 0, this._isExporting = !0;
        try {
          const { blob: s, fileName: e } = await M(t), o = URL.createObjectURL(s), r = document.createElement("a");
          r.href = o, r.download = e, r.click(), URL.revokeObjectURL(o);
        } catch (s) {
          this._error = s instanceof Error ? s.message : "The report export failed.";
        } finally {
          this._isExporting = !1;
        }
      }
    });
  }
  connectedCallback() {
    super.connectedCallback(), n(this, i, y).call(this, !0), z().then((t) => this._canIgnoreWords = t.canManage).catch(() => {
    });
  }
  render() {
    return a`
      <uui-box id="site-scan" headline="Site Content Scan">
        <div slot="header">Spelling (Hunspell) and grammar/style (Umbraco.AI) review, with saved reporting</div>
        <div class="actions">
          <uui-button
            label="Scan site"
            color="default"
            look="primary"
            state=${this._isLoading ? "waiting" : void 0}
            ?disabled=${this._isLoading}
            @click=${m(this, b)}
          >Scan Site</uui-button>
          <uui-button
            label="Export report"
            look="secondary"
            ?disabled=${!this._result?.reportId || this._isExporting}
            @click=${() => m(this, f).call(this, this._result?.reportId)}
          >Export report</uui-button>
        </div>
        ${this._isLoading ? n(this, i, k).call(this) : d}
        ${this._error ? a`<p class="error-message">${this._error}</p>` : d}
        ${n(this, i, L).call(this)}
      </uui-box>

      ${n(this, i, R).call(this)}
      ${n(this, i, W).call(this)}
      ${n(this, i, C).call(this)}
    `;
  }
};
i = /* @__PURE__ */ new WeakSet();
g = function(t) {
  this._result = t, this._rows = j(t);
};
y = async function(t) {
  this._isHistoryLoading = !0, this._historyError = void 0;
  try {
    this._history = await O(), t && this._history.length > 0 && n(this, i, g).call(this, await $(this._history[0].reportId));
  } catch (s) {
    this._historyError = s instanceof Error ? s.message : "The report history failed to load.";
  } finally {
    this._isHistoryLoading = !1;
  }
};
b = /* @__PURE__ */ new WeakMap();
v = /* @__PURE__ */ new WeakMap();
f = /* @__PURE__ */ new WeakMap();
I = async function(t) {
  this._error = void 0;
  try {
    await N(t), this._result && n(this, i, g).call(this, B(this._result, t));
  } catch (s) {
    this._error = s instanceof Error ? s.message : "The word could not be ignored.";
  }
};
S = function() {
  return !!(this._result?.reportId && this._history[0]?.reportId === this._result.reportId);
};
w = function(t) {
  return new Intl.DateTimeFormat(void 0, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(t));
};
k = function() {
  const { message: t, percent: s } = G(this._scanProgress, this._scanElapsedSeconds);
  return a`
      <div class="scan-progress" role="status" aria-live="polite">
        <p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>${t}</span></p>
        ${s !== void 0 ? a`<uui-progress-bar .progress=${s}></uui-progress-bar>` : d}
      </div>
    `;
};
L = function() {
  return this._result ? a`
      <div class="report-meta">
        <span>${n(this, i, S).call(this) ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt ? a`<span>Scanned ${n(this, i, w).call(this, this._result.createdAt)}</span>` : d}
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
    ` : a`<p class="status-message">Run a scan to review spelling and grammar issues across your site.</p>`;
};
R = function() {
  return this._result?.warnings.length ? a`
      <uui-box headline="Warnings">
        <ul class="warnings">
          ${this._result.warnings.map((t) => a`<li>${t}</li>`)}
        </ul>
      </uui-box>
    ` : d;
};
W = function() {
  const t = this._result?.pages.length ?? 0;
  return a`
      <uui-box id="results" headline="Results" class="flush">
        ${this._result ? a`<div slot="header">${this._rows.length} issue${this._rows.length === 1 ? "" : "s"} across ${t} page${t === 1 ? "" : "s"}</div>` : d}
        ${this._result ? this._rows.length === 0 ? a`<p class="note">No spelling or grammar issues found in this report.</p>` : a`<wordsmith-issues-table
                show-page
                ?can-ignore=${this._canIgnoreWords}
                .rows=${this._rows}
                @ignore-word=${(s) => n(this, i, I).call(this, s.detail)}
              ></wordsmith-issues-table>` : a`<p class="note">Run a scan, or open a saved report below, to see the issues found.</p>`}
      </uui-box>
    `;
};
C = function() {
  return a`
      <uui-box id="history" headline="Report history" class="flush">
        ${this._isHistoryLoading ? a`<p class="note status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>` : d}
        ${this._historyError ? a`<p class="note error-message">${this._historyError}</p>` : d}
        ${this._history.length === 0 && !this._isHistoryLoading ? a`<p class="note">No saved reports yet. Run your first site scan to create one.</p>` : a`
              <uui-table aria-label="Saved scan reports">
                <uui-table-head>
                  <uui-table-head-cell>Scanned</uui-table-head-cell>
                  <uui-table-head-cell>Issues</uui-table-head-cell>
                  <uui-table-head-cell>Pages</uui-table-head-cell>
                  <uui-table-head-cell></uui-table-head-cell>
                </uui-table-head>
                ${this._history.map(
    (t) => a`
                    <uui-table-row class=${this._result?.reportId === t.reportId ? "active" : ""}>
                      <uui-table-cell>
                        <strong>${n(this, i, w).call(this, t.createdAt)}</strong>
                        ${this._result?.reportId === t.reportId ? a`<uui-tag look="secondary" compact>Viewing</uui-tag>` : d}
                      </uui-table-cell>
                      <uui-table-cell>${t.totalIssues}</uui-table-cell>
                      <uui-table-cell>${t.pageCount}</uui-table-cell>
                      <uui-table-cell>
                        <div class="actions">
                          <uui-button compact label="View report" look="secondary" @click=${(s) => m(this, v).call(this, s, t.reportId)}>View</uui-button>
                          <uui-button compact label="Export report" look="outline" @click=${() => m(this, f).call(this, t.reportId)}>Export</uui-button>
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
l.styles = [
  V,
  U`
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
l = c([
  D("wordsmith-dashboard")
], l);
const et = l;
export {
  l as WordsmithDashboardElement,
  et as default
};
//# sourceMappingURL=dashboard.element-C4D7Eykg.js.map
