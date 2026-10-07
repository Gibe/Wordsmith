import { LitElement as N, nothing as p, html as t, css as G, state as l, customElement as U } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as j } from "@umbraco-cms/backoffice/element-api";
import { s as V, g as E, e as B, l as F, a as q } from "./grammar-checker.client-Ds08366q.js";
import { a as k, w as I, g as J, r as K, i as Q } from "./scan-result.utils-DZbSlHuU.js";
var X = Object.defineProperty, Y = Object.getOwnPropertyDescriptor, W = (e) => {
  throw TypeError(e);
}, n = (e, s, r, c) => {
  for (var d = c > 1 ? void 0 : c ? Y(s, r) : s, y = e.length - 1, _; y >= 0; y--)
    (_ = e[y]) && (d = (c ? _(s, r, d) : _(d)) || d);
  return c && d && X(s, r, d), d;
}, S = (e, s, r) => s.has(e) || W("Cannot " + r), u = (e, s, r) => (S(e, s, "read from private field"), r ? r.call(e) : s.get(e)), g = (e, s, r) => s.has(e) ? W("Cannot add the same private member more than once") : s instanceof WeakSet ? s.add(e) : s.set(e, r), i = (e, s, r) => (S(e, s, "access private method"), r), a, C, h, v, m, L, T, x, A, b, w, f, R, z, P, H, M, O, D, $;
let o = class extends j(N) {
  constructor() {
    super(...arguments), g(this, a), this._history = [], this._isLoading = !1, this._isHistoryLoading = !1, this._isExporting = !1, this._ignoredWords = { words: [], canManage: !1 }, this._ignoredWordInput = "", g(this, v, (e) => i(this, a, h).call(this, () => k(e), () => {
      this._result && (this._result = I(this._result, e));
    })), g(this, m, () => {
      const e = this._ignoredWordInput.trim();
      if (e)
        return i(this, a, h).call(this, () => k(e), () => {
          this._ignoredWordInput = "", this._result && (this._result = I(this._result, e));
        });
    }), g(this, b, async (e) => {
      const s = e.currentTarget;
      s.state = "waiting", this._isLoading = !0, this._error = void 0;
      try {
        this._result = await V(), await i(this, a, x).call(this, !1), s.state = "success";
      } catch (r) {
        this._error = r instanceof Error ? r.message : "The scan failed.", s.state = "failed";
      } finally {
        this._isLoading = !1;
      }
    }), g(this, w, async (e, s) => {
      const r = e.currentTarget;
      r.state = "waiting", this._error = void 0;
      try {
        this._result = await E(s), r.state = void 0, await this.updateComplete, this.shadowRoot?.getElementById("site-scan")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (c) {
        this._error = c instanceof Error ? c.message : "The report could not be opened.", r.state = "failed";
      }
    }), g(this, f, async (e) => {
      if (e) {
        this._error = void 0, this._isExporting = !0;
        try {
          const { blob: s, fileName: r } = await B(e), c = URL.createObjectURL(s), d = document.createElement("a");
          d.href = c, d.download = r, d.click(), URL.revokeObjectURL(c);
        } catch (s) {
          this._error = s instanceof Error ? s.message : "The report export failed.";
        } finally {
          this._isExporting = !1;
        }
      }
    });
  }
  connectedCallback() {
    super.connectedCallback(), i(this, a, x).call(this, !0), i(this, a, A).call(this), i(this, a, C).call(this);
  }
  render() {
    return t`
      <div class="layout">
        <aside class="layout-sidebar">
          ${i(this, a, M).call(this)}
        </aside>

        <div class="layout-main">
          ${i(this, a, R).call(this)}

          <uui-box id="site-scan" headline="Site Content Scan">
            <div slot="header">Spelling (Hunspell) and grammar/style (Umbraco.AI) review, with saved reporting</div>
            <p>
              Scan text-bearing content properties, review saved reports, and export report files
              for follow-up tracking.
            </p>
            <div class="primary-actions">
              <uui-button
                label="Scan site"
                color="default"
                look="primary"
                state=${this._isLoading ? "waiting" : void 0}
                ?disabled=${this._isLoading}
                @click=${u(this, b)}
              >
                Scan Site
              </uui-button>
              <uui-button
                label="Export report"
                look="secondary"
                ?disabled=${!this._result?.reportId || this._isExporting}
                @click=${() => u(this, f).call(this, this._result?.reportId)}>
                Export report
              </uui-button>
            </div>
            ${this._isLoading ? t`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Scanning content and saving report...</span></p>` : p}
            ${this._error ? t`<p class="error-message">${this._error}</p>` : p}
            ${i(this, a, z).call(this)}
          </uui-box>

          ${i(this, a, L).call(this)}
          ${i(this, a, H).call(this)}
          ${i(this, a, P).call(this)}
          ${this._result?.pages.map((e) => i(this, a, O).call(this, e))}
        </div>
      </div>
    `;
  }
};
a = /* @__PURE__ */ new WeakSet();
C = async function() {
  try {
    this._ignoredWords = await J();
  } catch (e) {
    this._ignoredWordsError = e instanceof Error ? e.message : "The ignored words could not be loaded.";
  }
};
h = async function(e, s) {
  this._ignoredWordsError = void 0;
  try {
    this._ignoredWords = await e(), s?.();
  } catch (r) {
    this._ignoredWordsError = r instanceof Error ? r.message : "The ignore list could not be updated.";
  }
};
v = /* @__PURE__ */ new WeakMap();
m = /* @__PURE__ */ new WeakMap();
L = function() {
  const { words: e, canManage: s } = this._ignoredWords;
  return t`
      <uui-box headline="Ignored Words">
        <div slot="header">Words the spell checker never flags - brand names, people, products, jargon</div>
        ${this._ignoredWordsError ? t`<p class="error-message">${this._ignoredWordsError}</p>` : p}
        ${s ? t`
              <div class="ignored-word-form">
                <uui-input
                  label="Word to ignore"
                  placeholder="Add a word..."
                  .value=${this._ignoredWordInput}
                  @input=${(r) => this._ignoredWordInput = r.target.value}
                  @keydown=${(r) => r.key === "Enter" && u(this, m).call(this)}
                ></uui-input>
                <uui-button label="Add word" look="secondary" ?disabled=${!this._ignoredWordInput.trim()} @click=${u(this, m)}>
                  Add
                </uui-button>
              </div>
            ` : t`<p class="status-message">Only administrators can change the ignore list.</p>`}
        ${e.length === 0 ? t`<p class="status-message">No words are being ignored.</p>` : t`
              <ul class="ignored-word-list">
                ${e.map(
    (r) => t`
                    <li>
                      <span>${r}</span>
                      ${s ? t`<button
                            type="button"
                            class="ignored-word-remove"
                            title=${`Stop ignoring "${r}"`}
                            aria-label=${`Stop ignoring ${r}`}
                            @click=${() => i(this, a, h).call(this, () => K(r))}
                          ><uui-icon name="icon-wrong"></uui-icon></button>` : p}
                    </li>
                  `
  )}
              </ul>
            `}
      </uui-box>
    `;
};
T = function(e) {
  return this._ignoredWords.canManage && Q(e) ? t`<uui-button
          compact
          look="outline"
          label=${`Ignore the word ${e.originalText} everywhere`}
          @click=${() => u(this, v).call(this, e.originalText)}
        >Ignore word</uui-button>` : p;
};
x = async function(e) {
  this._isHistoryLoading = !0, this._historyError = void 0;
  try {
    this._history = await F(), e && this._history.length > 0 && (this._result = await E(this._history[0].reportId));
  } catch (s) {
    this._historyError = s instanceof Error ? s.message : "The report history failed to load.";
  } finally {
    this._isHistoryLoading = !1;
  }
};
A = async function() {
  this._grammarStatusError = void 0;
  try {
    this._grammarStatus = await q();
  } catch (e) {
    this._grammarStatusError = e instanceof Error ? e.message : "The grammar provider status could not be loaded.";
  }
};
b = /* @__PURE__ */ new WeakMap();
w = /* @__PURE__ */ new WeakMap();
f = /* @__PURE__ */ new WeakMap();
R = function() {
  return t`
      <uui-box headline="Grammar Provider">
        <div slot="header">Spelling always runs locally; grammar/style checking is powered by Umbraco.AI</div>
        ${this._grammarStatusError ? t`<p class="status-message">Grammar provider status is unavailable right now (${this._grammarStatusError}). Spelling checks still work.</p>` : this._grammarStatus ? this._grammarStatus.configured ? t`<p class="status-ok">Grammar checking: <strong>enabled</strong> via ${this._grammarStatus.provider}.</p>` : t`
                  <p class="status-warning">
                    Grammar checking: <strong>not configured</strong> - spelling-only checks are active.
                  </p>
                  <p>
                    An admin can enable it in <a href="/umbraco/section/settings" target="_blank" rel="noreferrer noopener">Settings &rarr; AI</a>:
                    create a Connection (API key for your AI provider of choice), then a Profile aliased
                    <code>wordsmith-grammar-check</code>.
                  </p>
                ` : t`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading grammar provider status...</span></p>`}
      </uui-box>
    `;
};
z = function() {
  return this._result ? t`
      <div class="report-meta">
        <span>${i(this, a, D).call(this) ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt ? t`<span>Scanned ${i(this, a, $).call(this, this._result.createdAt)}</span>` : p}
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
    ` : t`<p>Run a scan to review spelling and grammar issues across your site.</p>`;
};
P = function() {
  return this._result?.warnings.length ? t`
      <uui-box headline="Warnings">
        <ul class="warnings">
          ${this._result.warnings.map((e) => t`<li>${e}</li>`)}
        </ul>
      </uui-box>
    ` : p;
};
H = function() {
  return t`
      <uui-box headline="Scan History">
        ${this._isHistoryLoading ? t`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>` : p}
        ${this._historyError ? t`<p class="error-message">${this._historyError}</p>` : p}
        ${this._history.length === 0 && !this._isHistoryLoading ? t`<p>No saved reports yet. Run your first site scan to create one.</p>` : p}
        <div class="history-list">
          ${this._history.map(
    (e) => t`
              <article class="history-card ${this._result?.reportId === e.reportId ? "active" : ""}">
                <div>
                  <strong>${i(this, a, $).call(this, e.createdAt)}</strong>
                  <p class="history-meta">
                    ${e.totalIssues} issue${e.totalIssues === 1 ? "" : "s"} across
                    ${e.pageCount} page${e.pageCount === 1 ? "" : "s"}
                  </p>
                </div>
                <div class="history-actions">
                  <uui-button compact label="View report" look="secondary" @click=${(s) => u(this, w).call(this, s, e.reportId)}>
                    View
                  </uui-button>
                  <uui-button compact label="Export report" look="placeholder" @click=${() => u(this, f).call(this, e.reportId)}>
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
M = function() {
  return t`
      <uui-box headline="Pages in report">
        ${this._result?.pages.length ? t`
              <nav class="page-nav" aria-label="Reported pages">
                ${this._result.pages.map(
    (e) => t`
                    <article class="page-nav-card">
                      <a class="page-nav-link" href=${`#page-${e.pageId}`}>${e.pageName}</a>
                      <div class="page-nav-meta">
                        <span>${e.issueCount} issue${e.issueCount === 1 ? "" : "s"}</span>
                        <a class="node-link" href=${e.editPath}>Open node</a>
                      </div>
                    </article>
                  `
  )}
              </nav>
            ` : t`<p class="sidebar-empty">Run or open a report to see reported pages here.</p>`}
      </uui-box>
    `;
};
O = function(e) {
  return t`
      <uui-box id=${`page-${e.pageId}`} headline=${e.pageName}>
        <div slot="header" class="page-header">
          <span>${e.issueCount} issue${e.issueCount === 1 ? "" : "s"}</span>
          <a class="node-link" href=${e.editPath}>Open node</a>
        </div>
        <div class="page-meta">
          <span>Node ID: ${e.pageId}</span>
          <span>Content type: ${e.contentTypeAlias}</span>
        </div>
        <div class="issue-list">
          ${e.issues.map(
    (s) => t`
              <article class="issue-card">
                <div class="issue-topline">
                  <span class="issue-property">${s.propertyAlias}</span>
                  <span class="issue-type ${s.issueType}">${s.issueType}</span>
                  <span class="issue-source issue-source--${s.source.toLowerCase().replace(".", "-")}">${s.source}</span>
                </div>
                <p class="issue-message">${s.message}</p>
                ${s.originalText ? t`<p class="issue-snippet">Flagged: <span class="issue-flagged-text">${s.originalText}</span></p>` : p}
                <p class="issue-suggestion">
                  Suggestion: <span class="issue-suggested-text">${s.suggestions[0] ?? "No suggestion provided"}</span>
                </p>
                ${i(this, a, T).call(this, s)}
              </article>
            `
  )}
        </div>
      </uui-box>
    `;
};
D = function() {
  return !!(this._result?.reportId && this._history[0]?.reportId === this._result.reportId);
};
$ = function(e) {
  return new Intl.DateTimeFormat(void 0, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(e));
};
o.styles = [
  G`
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

      .ignored-word-form {
        display: flex;
        gap: 8px;
        margin-bottom: 12px;
      }

      .ignored-word-form uui-input {
        flex: 1;
      }

      .ignored-word-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .ignored-word-list li {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        border: 1px solid #d6dde5;
        border-radius: 999px;
        background: #f3f5f7;
        padding: 4px 6px 4px 14px;
      }

      .ignored-word-remove {
        display: inline-grid;
        place-items: center;
        width: 20px;
        height: 20px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: #53606c;
        cursor: pointer;
        font-size: 11px;
      }

      .ignored-word-remove:hover,
      .ignored-word-remove:focus-visible {
        background: #d6dde5;
        color: #a61b1b;
      }

      .issue-card uui-button {
        margin-top: 8px;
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
        display: flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        line-height: 0;
      }

      .loading-icon uui-loader-circle {
        display: block;
        margin: 0;
        font-size: 16px;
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
n([
  l()
], o.prototype, "_result", 2);
n([
  l()
], o.prototype, "_history", 2);
n([
  l()
], o.prototype, "_error", 2);
n([
  l()
], o.prototype, "_historyError", 2);
n([
  l()
], o.prototype, "_isLoading", 2);
n([
  l()
], o.prototype, "_isHistoryLoading", 2);
n([
  l()
], o.prototype, "_isExporting", 2);
n([
  l()
], o.prototype, "_grammarStatus", 2);
n([
  l()
], o.prototype, "_grammarStatusError", 2);
n([
  l()
], o.prototype, "_ignoredWords", 2);
n([
  l()
], o.prototype, "_ignoredWordInput", 2);
n([
  l()
], o.prototype, "_ignoredWordsError", 2);
o = n([
  U("wordsmith-dashboard")
], o);
const re = o;
export {
  o as WordsmithDashboardElement,
  re as default
};
//# sourceMappingURL=dashboard.element-DmxY97OD.js.map
