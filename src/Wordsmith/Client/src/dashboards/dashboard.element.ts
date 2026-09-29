import {
  LitElement,
  css,
  customElement,
  html,
  nothing,
  state,
} from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin } from "@umbraco-cms/backoffice/element-api";
import type {
  GrammarProviderName,
  GrammarSettings,
  GrammarStatus,
  PageScanResult,
  ScanReportSummary,
  ScanResult,
} from "../services/grammar-checker.types.js";
import {
  exportReport,
  getGrammarSettings,
  getGrammarStatus,
  getReport,
  listReports,
  scanSite,
  updateGrammarSettings,
} from "../services/grammar-checker.client.js";

const GRAMMAR_PROVIDERS: Array<{ value: GrammarProviderName; label: string }> = [
  { value: "None", label: "None (spelling only)" },
  { value: "Gemini", label: "Google Gemini" },
  { value: "OpenAi", label: "OpenAI" },
  { value: "Anthropic", label: "Anthropic" },
];

@customElement("wordsmith-dashboard")
export class WordsmithDashboardElement extends UmbElementMixin(LitElement) {
  @state()
  private _result?: ScanResult;

  @state()
  private _history: Array<ScanReportSummary> = [];

  @state()
  private _error?: string;

  @state()
  private _historyError?: string;

  @state()
  private _isLoading = false;

  @state()
  private _isHistoryLoading = false;

  @state()
  private _isExporting = false;

  @state()
  private _grammarStatus?: GrammarStatus;

  @state()
  private _grammarStatusError?: string;

  @state()
  private _grammarSettings?: GrammarSettings | null;

  @state()
  private _isSettingsLoading = false;

  @state()
  private _isSettingsSaving = false;

  @state()
  private _settingsError?: string;

  @state()
  private _settingsSavedMessage?: string;

  @state()
  private _formProvider: GrammarProviderName = "None";

  @state()
  private _formApiKey = "";

  @state()
  private _formModel = "";

  override connectedCallback(): void {
    super.connectedCallback();
    void this.#loadHistory(true);
    void this.#loadGrammarStatus();
    void this.#loadGrammarSettings();
  }

  async #loadHistory(selectLatest: boolean) {
    this._isHistoryLoading = true;
    this._historyError = undefined;

    try {
      this._history = await listReports();
      if (selectLatest && this._history.length > 0) {
        this._result = await getReport(this._history[0].reportId);
      }
    } catch (error) {
      this._historyError = error instanceof Error ? error.message : "The report history failed to load.";
    } finally {
      this._isHistoryLoading = false;
    }
  }

  async #loadGrammarStatus() {
    this._grammarStatusError = undefined;

    try {
      this._grammarStatus = await getGrammarStatus();
    } catch (error) {
      // Non-fatal: the scan/report UI still works with spelling-only checks
      // even if this status endpoint isn't available yet.
      this._grammarStatusError = error instanceof Error ? error.message : "The grammar provider status could not be loaded.";
    }
  }

  async #loadGrammarSettings() {
    this._isSettingsLoading = true;
    this._settingsError = undefined;

    try {
      // Returns null for non-admin users (403) - the settings form simply isn't shown then.
      this._grammarSettings = await getGrammarSettings();
      if (this._grammarSettings) {
        this._formProvider = this._grammarSettings.provider;
        this._formModel = this._grammarSettings.model ?? "";
      }
    } catch (error) {
      this._settingsError = error instanceof Error ? error.message : "The grammar settings could not be loaded.";
    } finally {
      this._isSettingsLoading = false;
    }
  }

  #onChangeFormProvider = (event: Event) => {
    this._formProvider = (event.target as HTMLSelectElement).value as GrammarProviderName;
  };

  #onChangeFormApiKey = (event: Event) => {
    this._formApiKey = (event.target as HTMLInputElement).value;
  };

  #onChangeFormModel = (event: Event) => {
    this._formModel = (event.target as HTMLInputElement).value;
  };

  #onClickSaveSettings = async () => {
    this._isSettingsSaving = true;
    this._settingsError = undefined;
    this._settingsSavedMessage = undefined;

    try {
      this._grammarSettings = await updateGrammarSettings({
        provider: this._formProvider,
        // Blank means "don't change the stored key"; the user must explicitly clear it via the
        // "Remove key" button (which sends an empty string) rather than by leaving this blank.
        apiKey: this._formApiKey.length > 0 ? this._formApiKey : undefined,
        model: this._formModel.length > 0 ? this._formModel : undefined,
      });
      this._formApiKey = "";
      this._settingsSavedMessage = "Grammar settings saved.";
      await this.#loadGrammarStatus();
    } catch (error) {
      this._settingsError = error instanceof Error ? error.message : "Saving the grammar settings failed.";
    } finally {
      this._isSettingsSaving = false;
    }
  };

  #onClickClearApiKey = async () => {
    this._isSettingsSaving = true;
    this._settingsError = undefined;
    this._settingsSavedMessage = undefined;

    try {
      this._grammarSettings = await updateGrammarSettings({
        provider: "None",
        apiKey: "",
      });
      this._formProvider = "None";
      this._formApiKey = "";
      this._settingsSavedMessage = "API key removed; grammar checking is now disabled (spelling-only).";
      await this.#loadGrammarStatus();
    } catch (error) {
      this._settingsError = error instanceof Error ? error.message : "Removing the API key failed.";
    } finally {
      this._isSettingsSaving = false;
    }
  };

  #onClickScan = async (event: Event) => {
    const buttonElement = event.currentTarget as HTMLElement & { state?: string };
    buttonElement.state = "waiting";
    this._isLoading = true;
    this._error = undefined;

    try {
      this._result = await scanSite();
      await this.#loadHistory(false);
      buttonElement.state = "success";
    } catch (error) {
      this._error = error instanceof Error ? error.message : "The scan failed.";
      buttonElement.state = "failed";
    } finally {
      this._isLoading = false;
    }
  };

  #onClickOpenReport = async (reportId: string) => {
    this._error = undefined;

    try {
      this._result = await getReport(reportId);
    } catch (error) {
      this._error = error instanceof Error ? error.message : "The report could not be opened.";
    }
  };

  #onClickExport = async (reportId?: string) => {
    if (!reportId) {
      return;
    }

    this._error = undefined;
    this._isExporting = true;

    try {
      const { blob, fileName } = await exportReport(reportId);
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = fileName;
      anchor.click();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      this._error = error instanceof Error ? error.message : "The report export failed.";
    } finally {
      this._isExporting = false;
    }
  };

  #renderGrammarStatus() {
    return html`
      <uui-box headline="Grammar Provider">
        <div slot="header">Spelling always runs locally; grammar/style checking is an optional BYO-key upgrade</div>
        ${this._grammarStatusError
          ? html`<p class="status-message">Grammar provider status is unavailable right now (${this._grammarStatusError}). Spelling checks still work.</p>`
          : this._grammarStatus
            ? this._grammarStatus.configured
              ? html`<p class="status-ok">Grammar checking: <strong>enabled</strong> via ${this._grammarStatus.provider}.</p>`
              : html`
                  <p class="status-warning">
                    Grammar checking: <strong>not configured</strong> - spelling-only checks are active.
                    An admin can enable it below (or via <code>appsettings.json</code>) to add full
                    grammar/style checking.
                  </p>
                `
            : html`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading grammar provider status...</span></p>`}
      </uui-box>
    `;
  }

  #renderGrammarSettingsForm() {
    if (this._isSettingsLoading || this._grammarSettings === undefined) {
      return this._isSettingsLoading
        ? html`
            <uui-box headline="Grammar Provider Settings">
              <p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading grammar provider settings...</span></p>
            </uui-box>
          `
        : nothing;
    }

    if (this._grammarSettings === null) {
      // Non-admin user - the settings endpoint returned 403. Nothing to show.
      return nothing;
    }

    const settings = this._grammarSettings;

    return html`
      <uui-box headline="Grammar Provider Settings">
        <div slot="header">
          Configure grammar/style checking here - no code or file access needed.
          ${settings.source === "Database"
            ? nothing
            : html`<em> Currently using the value configured in appsettings.json.</em>`}
        </div>

        <uui-form>
          <div class="settings-field">
            <label for="grammar-provider-select">Provider</label>
            <select id="grammar-provider-select" .value=${this._formProvider} @change=${this.#onChangeFormProvider}>
              ${GRAMMAR_PROVIDERS.map(
                (option) => html`<option value=${option.value} ?selected=${option.value === this._formProvider}>${option.label}</option>`,
              )}
            </select>
          </div>

          ${this._formProvider !== "None"
            ? html`
                <div class="settings-field">
                  <label for="grammar-api-key-input">API key</label>
                  <input
                    id="grammar-api-key-input"
                    type="password"
                    autocomplete="off"
                    placeholder=${settings.apiKeyConfigured ? "•••••••• (leave blank to keep the current key)" : "Paste your API key"}
                    .value=${this._formApiKey}
                    @input=${this.#onChangeFormApiKey}
                  />
                  ${this._formProvider === "Gemini"
                    ? html`
                        <p class="settings-hint">
                          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer noopener">
                            Get a free Google Gemini API key
                          </a>
                          - no credit card required.
                        </p>
                      `
                    : nothing}
                </div>

                <div class="settings-field">
                  <label for="grammar-model-input">Model override (optional)</label>
                  <input
                    id="grammar-model-input"
                    type="text"
                    placeholder="Leave blank to use the default model"
                    .value=${this._formModel}
                    @input=${this.#onChangeFormModel}
                  />
                </div>
              `
            : nothing}

          <div class="primary-actions">
            <uui-button
              look="primary"
              color="default"
              state=${this._isSettingsSaving ? "waiting" : undefined}
              ?disabled=${this._isSettingsSaving}
              @click=${this.#onClickSaveSettings}
            >
              Save
            </uui-button>
            ${settings.apiKeyConfigured
              ? html`
                  <uui-button
                    look="secondary"
                    color="danger"
                    ?disabled=${this._isSettingsSaving}
                    @click=${this.#onClickClearApiKey}
                  >
                    Remove API key
                  </uui-button>
                `
              : nothing}
          </div>

          ${this._settingsSavedMessage ? html`<p class="status-ok">${this._settingsSavedMessage}</p>` : nothing}
          ${this._settingsError ? html`<p class="error-message">${this._settingsError}</p>` : nothing}
        </uui-form>
      </uui-box>
    `;
  }

  #renderSummary() {
    if (!this._result) {
      return html`<p>Run a scan to review spelling and grammar issues across your site.</p>`;
    }

    return html`
      <div class="report-meta">
        <span>${this.#isLatestReport() ? "Viewing latest saved report" : "Viewing historical report"}</span>
        ${this._result.createdAt
          ? html`<span>Scanned ${this.#formatDate(this._result.createdAt)}</span>`
          : nothing}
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
    `;
  }

  #renderWarnings() {
    if (!this._result?.warnings.length) {
      return nothing;
    }

    return html`
      <uui-box headline="Warnings">
        <ul class="warnings">
          ${this._result.warnings.map((warning: string) => html`<li>${warning}</li>`) }
        </ul>
      </uui-box>
    `;
  }

  #renderHistory() {
    return html`
      <uui-box headline="Scan History">
        ${this._isHistoryLoading ? html`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Loading saved reports...</span></p>` : nothing}
        ${this._historyError ? html`<p class="error-message">${this._historyError}</p>` : nothing}
        ${this._history.length === 0 && !this._isHistoryLoading
          ? html`<p>No saved reports yet. Run your first site scan to create one.</p>`
          : nothing}
        <div class="history-list">
          ${this._history.map(
            (report) => html`
              <article class="history-card ${this._result?.reportId === report.reportId ? "active" : ""}">
                <div>
                  <strong>${this.#formatDate(report.createdAt)}</strong>
                  <p class="history-meta">
                    ${report.totalIssues} issue${report.totalIssues === 1 ? "" : "s"} across
                    ${report.pageCount} page${report.pageCount === 1 ? "" : "s"}
                  </p>
                </div>
                <div class="history-actions">
                  <uui-button compact look="secondary" @click=${() => this.#onClickOpenReport(report.reportId)}>
                    View
                  </uui-button>
                  <uui-button compact look="placeholder" @click=${() => this.#onClickExport(report.reportId)}>
                    Export report
                  </uui-button>
                </div>
              </article>
            `,
          )}
        </div>
      </uui-box>
    `;
  }

  #renderReportSidebar() {
    return html`
      <uui-box headline="Pages in report">
        ${!this._result?.pages.length
          ? html`<p class="sidebar-empty">Run or open a report to see reported pages here.</p>`
          : html`
              <nav class="page-nav" aria-label="Reported pages">
                ${this._result.pages.map(
                  (page: PageScanResult) => html`
                    <article class="page-nav-card">
                      <a class="page-nav-link" href=${`#page-${page.pageId}`}>${page.pageName}</a>
                      <div class="page-nav-meta">
                        <span>${page.issueCount} issue${page.issueCount === 1 ? "" : "s"}</span>
                        <a class="node-link" href=${page.editPath}>Open node</a>
                      </div>
                    </article>
                  `,
                )}
              </nav>
            `}
      </uui-box>
    `;
  }

  #renderPage(page: PageScanResult) {
    return html`
      <uui-box id=${`page-${page.pageId}`} headline=${page.pageName}>
        <div slot="header" class="page-header">
          <span>${page.issueCount} issue${page.issueCount === 1 ? "" : "s"}</span>
          <a class="node-link" href=${page.editPath}>Open node</a>
        </div>
        <div class="page-meta">
          <span>Node ID: ${page.pageId}</span>
          <span>Content type: ${page.contentTypeAlias}</span>
        </div>
        <div class="issue-list">
          ${page.issues.map(
            (issue) => html`
              <article class="issue-card">
                <div class="issue-topline">
                  <span class="issue-property">${issue.propertyAlias}</span>
                  <span class="issue-type ${issue.issueType}">${issue.issueType}</span>
                  <span class="issue-source issue-source--${issue.source.toLowerCase()}">${issue.source}</span>
                </div>
                <p class="issue-message">${issue.message}</p>
                ${issue.originalText
                  ? html`<p class="issue-snippet">Flagged: <span class="issue-flagged-text">${issue.originalText}</span></p>`
                  : nothing}
                <p class="issue-suggestion">
                  Suggestion: <span class="issue-suggested-text">${issue.suggestions[0] ?? "No suggestion provided"}</span>
                </p>
              </article>
            `,
          )}
        </div>
      </uui-box>
    `;
  }

  #isLatestReport(): boolean {
    return Boolean(this._result?.reportId && this._history[0]?.reportId === this._result.reportId);
  }

  #formatDate(value: string): string {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  }

  render() {
    return html`
      <div class="layout">
        <aside class="layout-sidebar">
          ${this.#renderReportSidebar()}
        </aside>

        <div class="layout-main">
          ${this.#renderGrammarStatus()}
          ${this.#renderGrammarSettingsForm()}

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
                state=${this._isLoading ? "waiting" : undefined}
                ?disabled=${this._isLoading}
                @click=${this.#onClickScan}
              >
                Scan Site
              </uui-button>
              <uui-button
                look="secondary"
                ?disabled=${!this._result?.reportId || this._isExporting}
                @click=${() => this.#onClickExport(this._result?.reportId)}>
                Export report
              </uui-button>
            </div>
            ${this._isLoading ? html`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Scanning content and saving report...</span></p>` : nothing}
            ${this._error ? html`<p class="error-message">${this._error}</p>` : nothing}
            ${this.#renderSummary()}
          </uui-box>

          ${this.#renderHistory()}
          ${this.#renderWarnings()}
          ${this._result?.pages.map((page: PageScanResult) => this.#renderPage(page))}
        </div>
      </div>
    `;
  }

  static styles = [
    css`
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
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "wordsmith-dashboard": WordsmithDashboardElement;
  }
}

export default WordsmithDashboardElement;
