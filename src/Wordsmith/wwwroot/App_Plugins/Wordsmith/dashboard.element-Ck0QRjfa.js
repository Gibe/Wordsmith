import { LitElement as T, nothing as c, html as a, css as A, state as p, customElement as z } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as H } from "@umbraco-cms/backoffice/element-api";
import { s as W, g as b, e as D, l as O, a as G } from "./grammar-checker.client-Ds08366q.js";
var N = Object.defineProperty, U = Object.getOwnPropertyDescriptor, w = (s) => {
  throw TypeError(s);
}, l = (s, e, t, d) => {
  for (var n = d > 1 ? void 0 : d ? U(e, t) : e, m = s.length - 1, f; m >= 0; m--)
    (f = s[m]) && (n = (d ? f(e, t, n) : f(n)) || n);
  return d && n && N(e, t, n), n;
}, $ = (s, e, t) => e.has(s) || w("Cannot " + t), g = (s, e, t) => ($(s, e, "read from private field"), t ? t.call(s) : e.get(s)), u = (s, e, t) => e.has(s) ? w("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(s) : e.set(s, t), o = (s, e, t) => ($(s, e, "access private method"), t), r, y, k, v, x, h, S, E, I, C, L, R, P, _;
let i = class extends H(T) {
  constructor() {
    super(...arguments), u(this, r), this._history = [], this._isLoading = !1, this._isHistoryLoading = !1, this._isExporting = !1, u(this, v, async (s) => {
      const e = s.currentTarget;
      e.state = "waiting", this._isLoading = !0, this._error = void 0;
      try {
        this._result = await W(), await o(this, r, y).call(this, !1), e.state = "success";
      } catch (t) {
        this._error = t instanceof Error ? t.message : "The scan failed.", e.state = "failed";
      } finally {
        this._isLoading = !1;
      }
    }), u(this, x, async (s) => {
      this._error = void 0;
      try {
        this._result = await b(s);
      } catch (e) {
        this._error = e instanceof Error ? e.message : "The report could not be opened.";
      }
    }), u(this, h, async (s) => {
      if (s) {
        this._error = void 0, this._isExporting = !0;
        try {
          const { blob: e, fileName: t } = await D(s), d = URL.createObjectURL(e), n = document.createElement("a");
          n.href = d, n.download = t, n.click(), URL.revokeObjectURL(d);
        } catch (e) {
          this._error = e instanceof Error ? e.message : "The report export failed.";
        } finally {
          this._isExporting = !1;
        }
      }
    });
  }
  connectedCallback() {
    super.connectedCallback(), o(this, r, y).call(this, !0), o(this, r, k).call(this);
  }
  render() {
    return a`
      <div class="layout">
        <aside class="layout-sidebar">
          ${o(this, r, L).call(this)}
        </aside>

        <div class="layout-main">
          ${o(this, r, S).call(this)}

          <uui-box headline="Site Content Scan">
            <div slot="header">Spelling (Hunspell) and grammar/style (Umbraco.AI) review, with saved reporting</div>
            <p>
              Scan text-bearing content properties, review saved reports, and export report files
              for follow-up tracking.
            </p>
            <div class="primary-actions">
              <uui-button
                color="default"
                look="primary"
                state=${this._isLoading ? "waiting" : void 0}
                ?disabled=${this._isLoading}
                @click=${g(this, v)}
              >
                Scan Site
              </uui-button>
              <uui-button
                look="secondary"
                ?disabled=${!this._result?.reportId || this._isExporting}
                @click=${() => g(this, h).call(this, this._result?.reportId)}>
                Export report
              </uui-button>
            </div>
            ${this._isLoading ? a`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Scanning content and saving report...</span></p>` : c}
            ${this._error ? a`<p class="error-message">${this._error}</p>` : c}
            ${o(this, r, E).call(this)}
          </uui-box>

          ${o(this, r, C).call(this)}
          ${o(this, r, I).call(this)}
          ${this._result?.pages.map((s) => o(this, r, R).call(this, s))}
        </div>
      </div>
    `;
  }
};
r = /* @__PURE__ */ new WeakSet();
y = async function(s) {
  this._isHistoryLoading = !0, this._historyError = void 0;
  try {
    this._history = await O(), s && this._history.length > 0 && (this._result = await b(this._history[0].reportId));
  } catch (e) {
    this._historyError = e instanceof Error ? e.message : "The report history failed to load.";
  } finally {
    this._isHistoryLoading = !1;
  }
};
k = async function() {
  this._grammarStatusError = void 0;
  try {
    this._grammarStatus = await G();
  } catch (s) {
    this._grammarStatusError = s instanceof Error ? s.message : "The grammar provider status could not be loaded.";
  }
};
v = /* @__PURE__ */ new WeakMap();
x = /* @__PURE__ */ new WeakMap();
h = /* @__PURE__ */ new WeakMap();
S = function() {
  return a`
      <uui-box headline="Grammar Provider">
        <div slot="header">Spelling always runs locally; grammar/style checking is powered by Umbraco.AI</div>
        ${this._grammarStatusError ? a`<p class="status-message">Grammar provider status is unavailable right now (${this._grammarStatusError}). Spelling checks still work.</p>` : this._grammarStatus ? this._grammarStatus.configured ? a`<p class="status-ok">Grammar checking: <strong>enabled</strong> via ${this._grammarStatus.provider}.</p>` : a`
                  <p class="status-warning">
                    Grammar checking: <strong>not configured</strong> - spelling-only checks are active.
                  </p>
                  <p>
                    An admin can enable it in <a href="/umbraco/section/settings" target="_blank" rel="noreferrer noopener">Settings &rarr; AI</a>:
                    create a Connection (API key for your AI provider of choice), then a Profile aliased
                    <code>wordsmith-grammar-check</code>.
                  </p>
                ` : a`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading grammar provider status...</span></p>`}
      </uui-box>
    `;
};
E = function() {
  return this._result ? a`
      <div class="report-meta">
        <span>${o(this, r, P).call(this) ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt ? a`<span>Scanned ${o(this, r, _).call(this, this._result.createdAt)}</span>` : c}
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
    ` : a`<p>Run a scan to review spelling and grammar issues across your site.</p>`;
};
I = function() {
  return this._result?.warnings.length ? a`
      <uui-box headline="Warnings">
        <ul class="warnings">
          ${this._result.warnings.map((s) => a`<li>${s}</li>`)}
        </ul>
      </uui-box>
    ` : c;
};
C = function() {
  return a`
      <uui-box headline="Scan History">
        ${this._isHistoryLoading ? a`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>` : c}
        ${this._historyError ? a`<p class="error-message">${this._historyError}</p>` : c}
        ${this._history.length === 0 && !this._isHistoryLoading ? a`<p>No saved reports yet. Run your first site scan to create one.</p>` : c}
        <div class="history-list">
          ${this._history.map(
    (s) => a`
              <article class="history-card ${this._result?.reportId === s.reportId ? "active" : ""}">
                <div>
                  <strong>${o(this, r, _).call(this, s.createdAt)}</strong>
                  <p class="history-meta">
                    ${s.totalIssues} issue${s.totalIssues === 1 ? "" : "s"} across
                    ${s.pageCount} page${s.pageCount === 1 ? "" : "s"}
                  </p>
                </div>
                <div class="history-actions">
                  <uui-button compact look="secondary" @click=${() => g(this, x).call(this, s.reportId)}>
                    View
                  </uui-button>
                  <uui-button compact look="placeholder" @click=${() => g(this, h).call(this, s.reportId)}>
                    Export report
                  </uui-button>
                </div>
              </article>
            `
  )}
        </div>
      </uui-box>
    `;
};
L = function() {
  return a`
      <uui-box headline="Pages in report">
        ${this._result?.pages.length ? a`
              <nav class="page-nav" aria-label="Reported pages">
                ${this._result.pages.map(
    (s) => a`
                    <article class="page-nav-card">
                      <a class="page-nav-link" href=${`#page-${s.pageId}`}>${s.pageName}</a>
                      <div class="page-nav-meta">
                        <span>${s.issueCount} issue${s.issueCount === 1 ? "" : "s"}</span>
                        <a class="node-link" href=${s.editPath}>Open node</a>
                      </div>
                    </article>
                  `
  )}
              </nav>
            ` : a`<p class="sidebar-empty">Run or open a report to see reported pages here.</p>`}
      </uui-box>
    `;
};
R = function(s) {
  return a`
      <uui-box id=${`page-${s.pageId}`} headline=${s.pageName}>
        <div slot="header" class="page-header">
          <span>${s.issueCount} issue${s.issueCount === 1 ? "" : "s"}</span>
          <a class="node-link" href=${s.editPath}>Open node</a>
        </div>
        <div class="page-meta">
          <span>Node ID: ${s.pageId}</span>
          <span>Content type: ${s.contentTypeAlias}</span>
        </div>
        <div class="issue-list">
          ${s.issues.map(
    (e) => a`
              <article class="issue-card">
                <div class="issue-topline">
                  <span class="issue-property">${e.propertyAlias}</span>
                  <span class="issue-type ${e.issueType}">${e.issueType}</span>
                  <span class="issue-source issue-source--${e.source.toLowerCase().replace(".", "-")}">${e.source}</span>
                </div>
                <p class="issue-message">${e.message}</p>
                ${e.originalText ? a`<p class="issue-snippet">Flagged: <span class="issue-flagged-text">${e.originalText}</span></p>` : c}
                <p class="issue-suggestion">
                  Suggestion: <span class="issue-suggested-text">${e.suggestions[0] ?? "No suggestion provided"}</span>
                </p>
              </article>
            `
  )}
        </div>
      </uui-box>
    `;
};
P = function() {
  return !!(this._result?.reportId && this._history[0]?.reportId === this._result.reportId);
};
_ = function(s) {
  return new Intl.DateTimeFormat(void 0, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(s));
};
i.styles = [
  A`
      :host {
        display: block;
        padding: var(--uui-size-layout-1);
      }

      .layout {
        display: grid;
        gap: var(--uui-size-layout-1);
        grid-template-columns: minmax(250px, 300px) minmax(0, 1fr);
        align-items: start;
      }

      .layout-sidebar {
        position: sticky;
        top: var(--uui-size-layout-1);
      }

      .layout-main {
        min-width: 0;
      }

      uui-box {
        margin-bottom: var(--uui-size-layout-1);
      }

      .primary-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 12px;
      }

      .report-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        color: #53606c;
        font-size: 13px;
        margin-top: 16px;
      }

      .summary-grid {
        display: grid;
        gap: 12px;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        margin-top: 16px;
      }

      .summary-card {
        background: #f5f7fa;
        border-radius: 10px;
        padding: 14px;
      }

      .summary-label {
        display: block;
        color: #53606c;
        font-size: 12px;
        margin-bottom: 6px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .history-list,
      .page-nav,
      .issue-list {
        display: grid;
        gap: 12px;
      }

      .history-card,
      .page-nav-card {
        border: 1px solid #d6dde5;
        border-radius: 10px;
        padding: 14px;
        background: #fff;
      }

      .history-card {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
      }

      .history-card.active {
        border-color: #2152a3;
        background: #f5f8ff;
      }

      .history-meta,
      .page-nav-meta,
      .sidebar-empty {
        color: #53606c;
        font-size: 13px;
      }

      .history-meta {
        margin: 6px 0 0;
      }

      .page-nav-link {
        color: #172a3a;
        font-weight: 700;
        text-decoration: none;
      }

      .page-nav-link:hover,
      .node-link:hover {
        text-decoration: underline;
      }

      .page-nav-meta {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        margin-top: 8px;
      }

      .history-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }

      .page-header {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .page-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        color: #53606c;
        font-size: 13px;
        margin-bottom: 16px;
      }

      .issue-card {
        border: 1px solid #d6dde5;
        border-radius: 10px;
        padding: 14px;
        background: #fff;
      }

      .issue-topline {
        display: grid;
        grid-template-columns: 1fr max-content max-content;
        align-items: center;
        gap: 12px;
        margin-bottom: 8px;
      }

      .issue-property {
        font-weight: 700;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .issue-type,
      .issue-source {
        border-radius: 999px;
        font-size: 12px;
        padding: 2px 10px;
        text-transform: capitalize;
        text-align: center;
        width: 90px;
      }

      .issue-type.grammar {
        background: #e6f0ff;
        color: #224d8f;
      }

      .issue-type.spelling {
        background: #fdebd2;
        color: #8a4b00;
      }

      .issue-type.style {
        background: #e9f8ef;
        color: #21613c;
      }

      .issue-type.other {
        background: #eff2f5;
        color: #495865;
      }

      .issue-source--hunspell {
        background: #fbe0e0;
        color: #8a2626;
      }

      .issue-source--umbraco-ai {
        background: #e6f0ff;
        color: #224d8f;
      }

      .issue-message,
      .issue-snippet,
      .issue-suggestion {
        margin: 8px 0 0;
      }

      .issue-snippet {
        color: #2d3b45;
      }

      .issue-flagged-text {
        color: #a61b1b;
        font-family: Consolas, monospace;
        text-decoration: line-through;
        text-decoration-color: #a61b1b88;
      }

      .issue-suggested-text {
        color: #1c7a3c;
        font-weight: 700;
        font-family: Consolas, monospace;
      }

      .node-link {
        color: #2152a3;
        text-decoration: none;
      }

      .status-message {
        color: #53606c;
      }

      .loading-message {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .loading-icon {
        display: inline-grid;
        place-items: center;
        width: 16px;
        height: 16px;
        flex-shrink: 0;
      }

      .loading-icon uui-loader-circle {
        --uui-loader-circle-size: 16px;
      }

      .status-ok {
        color: #1b6a44;
        font-weight: 600;
      }

      .status-warning {
        color: #8a4b00;
      }

      .error-message {
        color: #a61b1b;
        font-weight: 600;
      }

      .warnings {
        margin: 0;
        padding-left: 20px;
      }

      @media (max-width: 1100px) {
        .layout {
          grid-template-columns: 1fr;
        }

        .layout-sidebar {
          position: static;
        }
      }
    `
];
l([
  p()
], i.prototype, "_result", 2);
l([
  p()
], i.prototype, "_history", 2);
l([
  p()
], i.prototype, "_error", 2);
l([
  p()
], i.prototype, "_historyError", 2);
l([
  p()
], i.prototype, "_isLoading", 2);
l([
  p()
], i.prototype, "_isHistoryLoading", 2);
l([
  p()
], i.prototype, "_isExporting", 2);
l([
  p()
], i.prototype, "_grammarStatus", 2);
l([
  p()
], i.prototype, "_grammarStatusError", 2);
i = l([
  z("wordsmith-dashboard")
], i);
const V = i;
export {
  i as WordsmithDashboardElement,
  V as default
};
//# sourceMappingURL=dashboard.element-Ck0QRjfa.js.map
