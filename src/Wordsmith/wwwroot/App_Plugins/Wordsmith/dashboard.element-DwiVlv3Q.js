import { LitElement as N, nothing as p, html as r, css as G, state as c, customElement as j } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as V } from "@umbraco-cms/backoffice/element-api";
import { g as B, s as F, a as E, e as q, l as J, b as K } from "./grammar-checker.client-CbvyylW0.js";
import { a as k, w as I, g as Q, r as X, i as Y } from "./scan-result.utils-DZbSlHuU.js";
const Z = 5;
function ee(e, s = 0) {
  const t = s >= Z ? ` (${s}s)` : "";
  if (e?.state === "running" && e.total > 0) {
    const { completed: l, total: a } = e, u = Math.min(100, Math.round(l / a * 100));
    return l >= a ? { message: `Checked all ${a} text field${a === 1 ? "" : "s"} - saving the report...${t}`, percent: 100 } : { message: `Checking ${l} of ${a} text field${a === 1 ? "" : "s"}...${t}`, percent: u };
  }
  return e?.state === "complete" ? { message: `Saving the report...${t}`, percent: 100 } : { message: `Scanning content and saving report...${t}` };
}
function se() {
  if (typeof crypto < "u" && typeof crypto.randomUUID == "function")
    return crypto.randomUUID();
  const e = new Uint8Array(16);
  crypto.getRandomValues(e), e[6] = e[6] & 15 | 64, e[8] = e[8] & 63 | 128;
  const s = Array.from(e, (t) => t.toString(16).padStart(2, "0")).join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}
var te = Object.defineProperty, re = Object.getOwnPropertyDescriptor, S = (e) => {
  throw TypeError(e);
}, d = (e, s, t, l) => {
  for (var a = l > 1 ? void 0 : l ? re(s, t) : s, u = e.length - 1, h; u >= 0; u--)
    (h = e[u]) && (a = (l ? h(s, t, a) : h(a)) || a);
  return l && a && te(s, t, a), a;
}, W = (e, s, t) => s.has(e) || S("Cannot " + t), g = (e, s, t) => (W(e, s, "read from private field"), t ? t.call(e) : s.get(e)), m = (e, s, t) => s.has(e) ? S("Cannot add the same private member more than once") : s instanceof WeakSet ? s.add(e) : s.set(e, t), o = (e, s, t) => (W(e, s, "access private method"), t), i, C, f, v, y, L, A, x, P, b, T, $, _, R, z, D, M, U, H, O, w;
let n = class extends V(N) {
  constructor() {
    super(...arguments), m(this, i), this._history = [], this._isLoading = !1, this._scanElapsedSeconds = 0, this._isHistoryLoading = !1, this._isExporting = !1, this._ignoredWords = { words: [], canManage: !1 }, this._ignoredWordInput = "", m(this, v, (e) => o(this, i, f).call(this, () => k(e), () => {
      this._result && (this._result = I(this._result, e));
    })), m(this, y, () => {
      const e = this._ignoredWordInput.trim();
      if (e)
        return o(this, i, f).call(this, () => k(e), () => {
          this._ignoredWordInput = "", this._result && (this._result = I(this._result, e));
        });
    }), m(this, b, async (e) => {
      const s = e.currentTarget;
      s.state = "waiting", this._isLoading = !0, this._error = void 0, this._scanProgress = void 0, this._scanElapsedSeconds = 0;
      const t = se(), l = Date.now();
      let a = !1;
      const u = setInterval(async () => {
        if (this._scanElapsedSeconds = Math.round((Date.now() - l) / 1e3), !a) {
          a = !0;
          try {
            this._scanProgress = await B(t);
          } catch {
          } finally {
            a = !1;
          }
        }
      }, 1e3);
      try {
        this._result = await F(t), await o(this, i, x).call(this, !1), s.state = "success";
      } catch (h) {
        this._error = h instanceof Error ? h.message : "The scan failed.", s.state = "failed";
      } finally {
        clearInterval(u), this._isLoading = !1;
      }
    }), m(this, $, async (e, s) => {
      const t = e.currentTarget;
      t.state = "waiting", this._error = void 0;
      try {
        this._result = await E(s), t.state = void 0, await this.updateComplete, this.shadowRoot?.getElementById("site-scan")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (l) {
        this._error = l instanceof Error ? l.message : "The report could not be opened.", t.state = "failed";
      }
    }), m(this, _, async (e) => {
      if (e) {
        this._error = void 0, this._isExporting = !0;
        try {
          const { blob: s, fileName: t } = await q(e), l = URL.createObjectURL(s), a = document.createElement("a");
          a.href = l, a.download = t, a.click(), URL.revokeObjectURL(l);
        } catch (s) {
          this._error = s instanceof Error ? s.message : "The report export failed.";
        } finally {
          this._isExporting = !1;
        }
      }
    });
  }
  connectedCallback() {
    super.connectedCallback(), o(this, i, x).call(this, !0), o(this, i, P).call(this), o(this, i, C).call(this);
  }
  render() {
    return r`
      <div class="layout">
        <aside class="layout-sidebar">
          ${o(this, i, U).call(this)}
        </aside>

        <div class="layout-main">
          ${o(this, i, R).call(this)}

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
                @click=${g(this, b)}
              >
                Scan Site
              </uui-button>
              <uui-button
                label="Export report"
                look="secondary"
                ?disabled=${!this._result?.reportId || this._isExporting}
                @click=${() => g(this, _).call(this, this._result?.reportId)}>
                Export report
              </uui-button>
            </div>
            ${this._isLoading ? o(this, i, T).call(this) : p}
            ${this._error ? r`<p class="error-message">${this._error}</p>` : p}
            ${o(this, i, z).call(this)}
          </uui-box>

          ${o(this, i, L).call(this)}
          ${o(this, i, M).call(this)}
          ${o(this, i, D).call(this)}
          ${this._result?.pages.map((e) => o(this, i, H).call(this, e))}
        </div>
      </div>
    `;
  }
};
i = /* @__PURE__ */ new WeakSet();
C = async function() {
  try {
    this._ignoredWords = await Q();
  } catch (e) {
    this._ignoredWordsError = e instanceof Error ? e.message : "The ignored words could not be loaded.";
  }
};
f = async function(e, s) {
  this._ignoredWordsError = void 0;
  try {
    this._ignoredWords = await e(), s?.();
  } catch (t) {
    this._ignoredWordsError = t instanceof Error ? t.message : "The ignore list could not be updated.";
  }
};
v = /* @__PURE__ */ new WeakMap();
y = /* @__PURE__ */ new WeakMap();
L = function() {
  const { words: e, canManage: s } = this._ignoredWords;
  return r`
      <uui-box headline="Ignored Words">
        <div slot="header">Words the spell checker never flags - brand names, people, products, jargon</div>
        ${this._ignoredWordsError ? r`<p class="error-message">${this._ignoredWordsError}</p>` : p}
        ${s ? r`
              <div class="ignored-word-form">
                <uui-input
                  label="Word to ignore"
                  placeholder="Add a word..."
                  .value=${this._ignoredWordInput}
                  @input=${(t) => this._ignoredWordInput = t.target.value}
                  @keydown=${(t) => t.key === "Enter" && g(this, y).call(this)}
                ></uui-input>
                <uui-button label="Add word" look="secondary" ?disabled=${!this._ignoredWordInput.trim()} @click=${g(this, y)}>
                  Add
                </uui-button>
              </div>
            ` : r`<p class="status-message">Only administrators can change the ignore list.</p>`}
        ${e.length === 0 ? r`<p class="status-message">No words are being ignored.</p>` : r`
              <ul class="ignored-word-list">
                ${e.map(
    (t) => r`
                    <li>
                      <span>${t}</span>
                      ${s ? r`<button
                            type="button"
                            class="ignored-word-remove"
                            title=${`Stop ignoring "${t}"`}
                            aria-label=${`Stop ignoring ${t}`}
                            @click=${() => o(this, i, f).call(this, () => X(t))}
                          ><uui-icon name="icon-wrong"></uui-icon></button>` : p}
                    </li>
                  `
  )}
              </ul>
            `}
      </uui-box>
    `;
};
A = function(e) {
  return this._ignoredWords.canManage && Y(e) ? r`<uui-button
          compact
          look="outline"
          label=${`Ignore the word ${e.originalText} everywhere`}
          @click=${() => g(this, v).call(this, e.originalText)}
        >Ignore word</uui-button>` : p;
};
x = async function(e) {
  this._isHistoryLoading = !0, this._historyError = void 0;
  try {
    this._history = await J(), e && this._history.length > 0 && (this._result = await E(this._history[0].reportId));
  } catch (s) {
    this._historyError = s instanceof Error ? s.message : "The report history failed to load.";
  } finally {
    this._isHistoryLoading = !1;
  }
};
P = async function() {
  this._grammarStatusError = void 0;
  try {
    this._grammarStatus = await K();
  } catch (e) {
    this._grammarStatusError = e instanceof Error ? e.message : "The grammar provider status could not be loaded.";
  }
};
b = /* @__PURE__ */ new WeakMap();
T = function() {
  const { message: e, percent: s } = ee(this._scanProgress, this._scanElapsedSeconds);
  return r`
      <div class="scan-progress" role="status" aria-live="polite">
        <p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>${e}</span></p>
        ${s !== void 0 ? r`<uui-progress-bar .progress=${s}></uui-progress-bar>` : p}
      </div>
    `;
};
$ = /* @__PURE__ */ new WeakMap();
_ = /* @__PURE__ */ new WeakMap();
R = function() {
  return r`
      <uui-box headline="Grammar Provider">
        <div slot="header">Spelling always runs locally; grammar/style checking is powered by Umbraco.AI</div>
        ${this._grammarStatusError ? r`<p class="status-message">Grammar provider status is unavailable right now (${this._grammarStatusError}). Spelling checks still work.</p>` : this._grammarStatus ? this._grammarStatus.configured ? r`<p class="status-ok">Grammar checking: <strong>enabled</strong> via ${this._grammarStatus.provider}.</p>` : r`
                  <p class="status-warning">
                    Grammar checking: <strong>not configured</strong> - spelling-only checks are active.
                  </p>
                  <p>
                    An admin can enable it in <a href="/umbraco/section/settings" target="_blank" rel="noreferrer noopener">Settings &rarr; AI</a>:
                    create a Connection (API key for your AI provider of choice), then a Profile aliased
                    <code>wordsmith-grammar-check</code>.
                  </p>
                ` : r`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading grammar provider status...</span></p>`}
      </uui-box>
    `;
};
z = function() {
  return this._result ? r`
      <div class="report-meta">
        <span>${o(this, i, O).call(this) ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt ? r`<span>Scanned ${o(this, i, w).call(this, this._result.createdAt)}</span>` : p}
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
    ` : r`<p>Run a scan to review spelling and grammar issues across your site.</p>`;
};
D = function() {
  return this._result?.warnings.length ? r`
      <uui-box headline="Warnings">
        <ul class="warnings">
          ${this._result.warnings.map((e) => r`<li>${e}</li>`)}
        </ul>
      </uui-box>
    ` : p;
};
M = function() {
  return r`
      <uui-box headline="Scan History">
        ${this._isHistoryLoading ? r`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>` : p}
        ${this._historyError ? r`<p class="error-message">${this._historyError}</p>` : p}
        ${this._history.length === 0 && !this._isHistoryLoading ? r`<p>No saved reports yet. Run your first site scan to create one.</p>` : p}
        <div class="history-list">
          ${this._history.map(
    (e) => r`
              <article class="history-card ${this._result?.reportId === e.reportId ? "active" : ""}">
                <div>
                  <strong>${o(this, i, w).call(this, e.createdAt)}</strong>
                  <p class="history-meta">
                    ${e.totalIssues} issue${e.totalIssues === 1 ? "" : "s"} across
                    ${e.pageCount} page${e.pageCount === 1 ? "" : "s"}
                  </p>
                </div>
                <div class="history-actions">
                  <uui-button compact label="View report" look="secondary" @click=${(s) => g(this, $).call(this, s, e.reportId)}>
                    View
                  </uui-button>
                  <uui-button compact label="Export report" look="placeholder" @click=${() => g(this, _).call(this, e.reportId)}>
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
U = function() {
  return r`
      <uui-box headline="Pages in report">
        ${this._result?.pages.length ? r`
              <nav class="page-nav" aria-label="Reported pages">
                ${this._result.pages.map(
    (e) => r`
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
            ` : r`<p class="sidebar-empty">Run or open a report to see reported pages here.</p>`}
      </uui-box>
    `;
};
H = function(e) {
  return r`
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
    (s) => r`
              <article class="issue-card">
                <div class="issue-topline">
                  <span class="issue-property">${s.propertyAlias}</span>
                  <span class="issue-type ${s.issueType}">${s.issueType}</span>
                  <span class="issue-source issue-source--${s.source.toLowerCase().replace(".", "-")}">${s.source}</span>
                </div>
                <p class="issue-message">${s.message}</p>
                ${s.originalText ? r`<p class="issue-snippet">Flagged: <span class="issue-flagged-text">${s.originalText}</span></p>` : p}
                <p class="issue-suggestion">
                  Suggestion: <span class="issue-suggested-text">${s.suggestions[0] ?? "No suggestion provided"}</span>
                </p>
                ${o(this, i, A).call(this, s)}
              </article>
            `
  )}
        </div>
      </uui-box>
    `;
};
O = function() {
  return !!(this._result?.reportId && this._history[0]?.reportId === this._result.reportId);
};
w = function(e) {
  return new Intl.DateTimeFormat(void 0, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(e));
};
n.styles = [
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

      .scan-progress uui-progress-bar {
        margin-top: 8px;
        max-width: 480px;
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
d([
  c()
], n.prototype, "_result", 2);
d([
  c()
], n.prototype, "_history", 2);
d([
  c()
], n.prototype, "_error", 2);
d([
  c()
], n.prototype, "_historyError", 2);
d([
  c()
], n.prototype, "_isLoading", 2);
d([
  c()
], n.prototype, "_scanProgress", 2);
d([
  c()
], n.prototype, "_scanElapsedSeconds", 2);
d([
  c()
], n.prototype, "_isHistoryLoading", 2);
d([
  c()
], n.prototype, "_isExporting", 2);
d([
  c()
], n.prototype, "_grammarStatus", 2);
d([
  c()
], n.prototype, "_grammarStatusError", 2);
d([
  c()
], n.prototype, "_ignoredWords", 2);
d([
  c()
], n.prototype, "_ignoredWordInput", 2);
d([
  c()
], n.prototype, "_ignoredWordsError", 2);
n = d([
  j("wordsmith-dashboard")
], n);
const le = n;
export {
  n as WordsmithDashboardElement,
  le as default
};
//# sourceMappingURL=dashboard.element-DwiVlv3Q.js.map
