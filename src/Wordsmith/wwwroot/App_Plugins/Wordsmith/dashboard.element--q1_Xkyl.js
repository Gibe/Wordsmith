import { LitElement as T, nothing as d, html as t, css as D, state as n, customElement as H } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as F } from "@umbraco-cms/backoffice/element-api";
import { u as P, s as U, g as L, e as j, l as V, a as B, b as Y } from "./grammar-checker.client-BqOEqTdC.js";
var q = Object.defineProperty, J = Object.getOwnPropertyDescriptor, C = (e) => {
  throw TypeError(e);
}, r = (e, s, o, u) => {
  for (var p = u > 1 ? void 0 : u ? J(s, o) : s, f = e.length - 1, y; f >= 0; f--)
    (y = e[f]) && (p = (u ? y(s, o, p) : y(p)) || p);
  return u && p && q(s, o, p), p;
}, A = (e, s, o) => s.has(e) || C("Cannot " + o), g = (e, s, o) => (A(e, s, "read from private field"), o ? o.call(e) : s.get(e)), c = (e, s, o) => s.has(e) ? C("Cannot add the same private member more than once") : s instanceof WeakSet ? s.add(e) : s.set(e, o), l = (e, s, o) => (A(e, s, "access private method"), o), a, v, h, M, x, b, $, S, k, _, w, m, I, G, R, W, z, K, N, O, E;
const Q = [
  { value: "None", label: "None (spelling only)" },
  { value: "Gemini", label: "Google Gemini" },
  { value: "OpenAi", label: "OpenAI" },
  { value: "Anthropic", label: "Anthropic" }
];
let i = class extends F(T) {
  constructor() {
    super(...arguments), c(this, a), this._history = [], this._isLoading = !1, this._isHistoryLoading = !1, this._isExporting = !1, this._isSettingsLoading = !1, this._isSettingsSaving = !1, this._formProvider = "None", this._formApiKey = "", this._formModel = "", c(this, x, (e) => {
      this._formProvider = e.target.value;
    }), c(this, b, (e) => {
      this._formApiKey = e.target.value;
    }), c(this, $, (e) => {
      this._formModel = e.target.value;
    }), c(this, S, async () => {
      this._isSettingsSaving = !0, this._settingsError = void 0, this._settingsSavedMessage = void 0;
      try {
        this._grammarSettings = await P({
          provider: this._formProvider,
          // Blank means "don't change the stored key"; the user must explicitly clear it via the
          // "Remove key" button (which sends an empty string) rather than by leaving this blank.
          apiKey: this._formApiKey.length > 0 ? this._formApiKey : void 0,
          model: this._formModel.length > 0 ? this._formModel : void 0
        }), this._formApiKey = "", this._settingsSavedMessage = "Grammar settings saved.", await l(this, a, h).call(this);
      } catch (e) {
        this._settingsError = e instanceof Error ? e.message : "Saving the grammar settings failed.";
      } finally {
        this._isSettingsSaving = !1;
      }
    }), c(this, k, async () => {
      this._isSettingsSaving = !0, this._settingsError = void 0, this._settingsSavedMessage = void 0;
      try {
        this._grammarSettings = await P({
          provider: "None",
          apiKey: ""
        }), this._formProvider = "None", this._formApiKey = "", this._settingsSavedMessage = "API key removed; grammar checking is now disabled (spelling-only).", await l(this, a, h).call(this);
      } catch (e) {
        this._settingsError = e instanceof Error ? e.message : "Removing the API key failed.";
      } finally {
        this._isSettingsSaving = !1;
      }
    }), c(this, _, async (e) => {
      const s = e.currentTarget;
      s.state = "waiting", this._isLoading = !0, this._error = void 0;
      try {
        this._result = await U(), await l(this, a, v).call(this, !1), s.state = "success";
      } catch (o) {
        this._error = o instanceof Error ? o.message : "The scan failed.", s.state = "failed";
      } finally {
        this._isLoading = !1;
      }
    }), c(this, w, async (e) => {
      this._error = void 0;
      try {
        this._result = await L(e);
      } catch (s) {
        this._error = s instanceof Error ? s.message : "The report could not be opened.";
      }
    }), c(this, m, async (e) => {
      if (e) {
        this._error = void 0, this._isExporting = !0;
        try {
          const { blob: s, fileName: o } = await j(e), u = URL.createObjectURL(s), p = document.createElement("a");
          p.href = u, p.download = o, p.click(), URL.revokeObjectURL(u);
        } catch (s) {
          this._error = s instanceof Error ? s.message : "The report export failed.";
        } finally {
          this._isExporting = !1;
        }
      }
    });
  }
  connectedCallback() {
    super.connectedCallback(), l(this, a, v).call(this, !0), l(this, a, h).call(this), l(this, a, M).call(this);
  }
  render() {
    return t`
      <div class="layout">
        <aside class="layout-sidebar">
          ${l(this, a, K).call(this)}
        </aside>

        <div class="layout-main">
          ${l(this, a, I).call(this)}
          ${l(this, a, G).call(this)}

          <uui-box headline="Site Content Scan">
            <div slot="header">Spelling (Hunspell) and grammar/style (BYO-key LLM) review, with saved reporting</div>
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
                @click=${g(this, _)}
              >
                Scan Site
              </uui-button>
              <uui-button
                look="secondary"
                ?disabled=${!this._result?.reportId || this._isExporting}
                @click=${() => g(this, m).call(this, this._result?.reportId)}>
                Export report
              </uui-button>
            </div>
            ${this._isLoading ? t`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Scanning content and saving report...</span></p>` : d}
            ${this._error ? t`<p class="error-message">${this._error}</p>` : d}
            ${l(this, a, R).call(this)}
          </uui-box>

          ${l(this, a, z).call(this)}
          ${l(this, a, W).call(this)}
          ${this._result?.pages.map((e) => l(this, a, N).call(this, e))}
        </div>
      </div>
    `;
  }
};
a = /* @__PURE__ */ new WeakSet();
v = async function(e) {
  this._isHistoryLoading = !0, this._historyError = void 0;
  try {
    this._history = await V(), e && this._history.length > 0 && (this._result = await L(this._history[0].reportId));
  } catch (s) {
    this._historyError = s instanceof Error ? s.message : "The report history failed to load.";
  } finally {
    this._isHistoryLoading = !1;
  }
};
h = async function() {
  this._grammarStatusError = void 0;
  try {
    this._grammarStatus = await B();
  } catch (e) {
    this._grammarStatusError = e instanceof Error ? e.message : "The grammar provider status could not be loaded.";
  }
};
M = async function() {
  this._isSettingsLoading = !0, this._settingsError = void 0;
  try {
    this._grammarSettings = await Y(), this._grammarSettings && (this._formProvider = this._grammarSettings.provider, this._formModel = this._grammarSettings.model ?? "");
  } catch (e) {
    this._settingsError = e instanceof Error ? e.message : "The grammar settings could not be loaded.";
  } finally {
    this._isSettingsLoading = !1;
  }
};
x = /* @__PURE__ */ new WeakMap();
b = /* @__PURE__ */ new WeakMap();
$ = /* @__PURE__ */ new WeakMap();
S = /* @__PURE__ */ new WeakMap();
k = /* @__PURE__ */ new WeakMap();
_ = /* @__PURE__ */ new WeakMap();
w = /* @__PURE__ */ new WeakMap();
m = /* @__PURE__ */ new WeakMap();
I = function() {
  return t`
      <uui-box headline="Grammar Provider">
        <div slot="header">Spelling always runs locally; grammar/style checking is an optional BYO-key upgrade</div>
        ${this._grammarStatusError ? t`<p class="status-message">Grammar provider status is unavailable right now (${this._grammarStatusError}). Spelling checks still work.</p>` : this._grammarStatus ? this._grammarStatus.configured ? t`<p class="status-ok">Grammar checking: <strong>enabled</strong> via ${this._grammarStatus.provider}.</p>` : t`
                  <p class="status-warning">
                    Grammar checking: <strong>not configured</strong> - spelling-only checks are active.
                    An admin can enable it below (or via <code>appsettings.json</code>) to add full
                    grammar/style checking.
                  </p>
                ` : t`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading grammar provider status...</span></p>`}
      </uui-box>
    `;
};
G = function() {
  if (this._isSettingsLoading || this._grammarSettings === void 0)
    return this._isSettingsLoading ? t`
            <uui-box headline="Grammar Provider Settings">
              <p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading grammar provider settings...</span></p>
            </uui-box>
          ` : d;
  if (this._grammarSettings === null)
    return d;
  const e = this._grammarSettings;
  return t`
      <uui-box headline="Grammar Provider Settings">
        <div slot="header">
          Configure grammar/style checking here - no code or file access needed.
          ${e.source === "Database" ? d : t`<em> Currently using the value configured in appsettings.json.</em>`}
        </div>

        <uui-form>
          <div class="settings-field">
            <label for="grammar-provider-select">Provider</label>
            <select id="grammar-provider-select" .value=${this._formProvider} @change=${g(this, x)}>
              ${Q.map(
    (s) => t`<option value=${s.value} ?selected=${s.value === this._formProvider}>${s.label}</option>`
  )}
            </select>
          </div>

          ${this._formProvider !== "None" ? t`
                <div class="settings-field">
                  <label for="grammar-api-key-input">API key</label>
                  <input
                    id="grammar-api-key-input"
                    type="password"
                    autocomplete="off"
                    placeholder=${e.apiKeyConfigured ? "•••••••• (leave blank to keep the current key)" : "Paste your API key"}
                    .value=${this._formApiKey}
                    @input=${g(this, b)}
                  />
                  ${this._formProvider === "Gemini" ? t`
                        <p class="settings-hint">
                          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer noopener">
                            Get a free Google Gemini API key
                          </a>
                          - no credit card required.
                        </p>
                      ` : d}
                </div>

                <div class="settings-field">
                  <label for="grammar-model-input">Model override (optional)</label>
                  <input
                    id="grammar-model-input"
                    type="text"
                    placeholder="Leave blank to use the default model"
                    .value=${this._formModel}
                    @input=${g(this, $)}
                  />
                </div>
              ` : d}

          <div class="primary-actions">
            <uui-button
              look="primary"
              color="default"
              state=${this._isSettingsSaving ? "waiting" : void 0}
              ?disabled=${this._isSettingsSaving}
              @click=${g(this, S)}
            >
              Save
            </uui-button>
            ${e.apiKeyConfigured ? t`
                  <uui-button
                    look="secondary"
                    color="danger"
                    ?disabled=${this._isSettingsSaving}
                    @click=${g(this, k)}
                  >
                    Remove API key
                  </uui-button>
                ` : d}
          </div>

          ${this._settingsSavedMessage ? t`<p class="status-ok">${this._settingsSavedMessage}</p>` : d}
          ${this._settingsError ? t`<p class="error-message">${this._settingsError}</p>` : d}
        </uui-form>
      </uui-box>
    `;
};
R = function() {
  return this._result ? t`
      <div class="report-meta">
        <span>${l(this, a, O).call(this) ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt ? t`<span>Scanned ${l(this, a, E).call(this, this._result.createdAt)}</span>` : d}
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
W = function() {
  return this._result?.warnings.length ? t`
      <uui-box headline="Warnings">
        <ul class="warnings">
          ${this._result.warnings.map((e) => t`<li>${e}</li>`)}
        </ul>
      </uui-box>
    ` : d;
};
z = function() {
  return t`
      <uui-box headline="Scan History">
        ${this._isHistoryLoading ? t`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>` : d}
        ${this._historyError ? t`<p class="error-message">${this._historyError}</p>` : d}
        ${this._history.length === 0 && !this._isHistoryLoading ? t`<p>No saved reports yet. Run your first site scan to create one.</p>` : d}
        <div class="history-list">
          ${this._history.map(
    (e) => t`
              <article class="history-card ${this._result?.reportId === e.reportId ? "active" : ""}">
                <div>
                  <strong>${l(this, a, E).call(this, e.createdAt)}</strong>
                  <p class="history-meta">
                    ${e.totalIssues} issue${e.totalIssues === 1 ? "" : "s"} across
                    ${e.pageCount} page${e.pageCount === 1 ? "" : "s"}
                  </p>
                </div>
                <div class="history-actions">
                  <uui-button compact look="secondary" @click=${() => g(this, w).call(this, e.reportId)}>
                    View
                  </uui-button>
                  <uui-button compact look="placeholder" @click=${() => g(this, m).call(this, e.reportId)}>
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
K = function() {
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
N = function(e) {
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
                  <span class="issue-source issue-source--${s.source.toLowerCase()}">${s.source}</span>
                </div>
                <p class="issue-message">${s.message}</p>
                ${s.originalText ? t`<p class="issue-snippet">Flagged: <span class="issue-flagged-text">${s.originalText}</span></p>` : d}
                <p class="issue-suggestion">
                  Suggestion: <span class="issue-suggested-text">${s.suggestions[0] ?? "No suggestion provided"}</span>
                </p>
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
E = function(e) {
  return new Intl.DateTimeFormat(void 0, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(e));
};
i.styles = [
  D`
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

      .issue-source--gemini,
      .issue-source--openai,
      .issue-source--anthropic {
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

      .settings-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin-bottom: 14px;
        max-width: 420px;
      }

      .settings-field label {
        font-weight: 600;
        font-size: 13px;
      }

      .settings-field select,
      .settings-field input {
        border: 1px solid #d6dde5;
        border-radius: 6px;
        padding: 8px 10px;
        font-size: 14px;
        font-family: inherit;
      }

      .settings-hint {
        margin: 4px 0 0;
        font-size: 12px;
        color: #53606c;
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
r([
  n()
], i.prototype, "_result", 2);
r([
  n()
], i.prototype, "_history", 2);
r([
  n()
], i.prototype, "_error", 2);
r([
  n()
], i.prototype, "_historyError", 2);
r([
  n()
], i.prototype, "_isLoading", 2);
r([
  n()
], i.prototype, "_isHistoryLoading", 2);
r([
  n()
], i.prototype, "_isExporting", 2);
r([
  n()
], i.prototype, "_grammarStatus", 2);
r([
  n()
], i.prototype, "_grammarStatusError", 2);
r([
  n()
], i.prototype, "_grammarSettings", 2);
r([
  n()
], i.prototype, "_isSettingsLoading", 2);
r([
  n()
], i.prototype, "_isSettingsSaving", 2);
r([
  n()
], i.prototype, "_settingsError", 2);
r([
  n()
], i.prototype, "_settingsSavedMessage", 2);
r([
  n()
], i.prototype, "_formProvider", 2);
r([
  n()
], i.prototype, "_formApiKey", 2);
r([
  n()
], i.prototype, "_formModel", 2);
i = r([
  H("wordsmith-dashboard")
], i);
const se = i;
export {
  i as WordsmithDashboardElement,
  se as default
};
//# sourceMappingURL=dashboard.element--q1_Xkyl.js.map
