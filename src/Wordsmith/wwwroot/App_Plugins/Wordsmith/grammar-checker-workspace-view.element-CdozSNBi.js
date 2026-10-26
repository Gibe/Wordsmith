import { LitElement as C, nothing as c, html as a, css as I, state as p, customElement as E } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as A } from "@umbraco-cms/backoffice/element-api";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT as T } from "@umbraco-cms/backoffice/document";
import { c as W } from "./grammar-checker.client-CbvyylW0.js";
import { g as O, a as L, w as M, i as K } from "./scan-result.utils-DZbSlHuU.js";
var P = Object.defineProperty, N = Object.getOwnPropertyDescriptor, x = (e) => {
  throw TypeError(e);
}, l = (e, s, t, d) => {
  for (var o = d > 1 ? void 0 : d ? N(s, t) : s, u = e.length - 1, g; u >= 0; u--)
    (g = e[u]) && (o = (d ? g(s, t, o) : g(o)) || o);
  return d && o && P(s, t, o), o;
}, v = (e, s, t) => s.has(e) || x("Cannot " + t), w = (e, s, t) => (v(e, s, "read from private field"), t ? t.call(e) : s.get(e)), h = (e, s, t) => s.has(e) ? x("Cannot add the same private member more than once") : s instanceof WeakSet ? s.add(e) : s.set(e, t), n = (e, s, t) => (v(e, s, "access private method"), t), m, _, r, b, y, $, f, k, S;
const G = 2, z = `wordsmith:scan-node:v${G}:`;
let i = class extends A(C) {
  constructor() {
    super(...arguments), h(this, r), this._isLoading = !1, this._canManageIgnoredWords = !1, h(this, m, async () => {
      if (!this._contentKey) {
        this._error = "The current page could not be identified for scanning.";
        return;
      }
      this._isLoading = !0, this._error = void 0;
      try {
        this._result = await W(this._contentKey), this._scannedAt = (/* @__PURE__ */ new Date()).toISOString(), n(this, r, f).call(this, this._result, this._scannedAt);
      } catch (e) {
        this._error = e instanceof Error ? e.message : "The page scan failed.";
      } finally {
        this._isLoading = !1;
      }
    }), h(this, _, async (e) => {
      this._error = void 0;
      try {
        await L(e), this._result && this._scannedAt && (this._result = M(this._result, e), n(this, r, f).call(this, this._result, this._scannedAt));
      } catch (s) {
        this._error = s instanceof Error ? s.message : "The word could not be ignored.";
      }
    });
  }
  async connectedCallback() {
    super.connectedCallback(), O().then((t) => this._canManageIgnoredWords = t.canManage).catch(() => {
    });
    const e = await this.getContext(T);
    this._contentKey = e?.getUnique()?.toString();
    const s = n(this, r, $).call(this);
    s && (this._result = s.result, this._scannedAt = s.scannedAt);
  }
  render() {
    return a`
      <uui-box headline="Page Grammar Scan">
        <p>Scan this node only, including title, subtitle, body, and other text-bearing properties.</p>
        <uui-button
          label="Scan this page"
          look="primary"
          color="default"
          state=${this._isLoading ? "waiting" : void 0}
          ?disabled=${this._isLoading || !this._contentKey}
          @click=${w(this, m)}
        >
          Scan this page
        </uui-button>
        ${this._isLoading ? a`<p class="status-message loading-message"><span class="loading-icon"><uui-loader-circle></uui-loader-circle></span><span>Scanning this page - checking spelling and grammar, this can take a few seconds...</span></p>` : c}
        ${!this._isLoading && this._scannedAt ? a`<p class="status-message">Last scanned: ${n(this, r, k).call(this, this._scannedAt)}</p>` : c}
        ${this._error ? a`<p class="error-message">${this._error}</p>` : c}
        ${this._result ? a`
              <div class="summary-grid">
                <div class="summary-card"><span class="summary-label">Issues found</span><strong>${this._result.totalIssues}</strong></div>
                <div class="summary-card"><span class="summary-label">Fields checked</span><strong>${this._result.totalPropertiesChecked}</strong></div>
              </div>
            ` : c}
        ${this._result?.warnings.length ? a`<ul class="warnings">${this._result.warnings.map((e) => a`<li>${e}</li>`)}</ul>` : c}
        ${this._result?.pages.map((e) => n(this, r, S).call(this, e))}
      </uui-box>
    `;
  }
};
m = /* @__PURE__ */ new WeakMap();
_ = /* @__PURE__ */ new WeakMap();
r = /* @__PURE__ */ new WeakSet();
b = function(e) {
  return this._canManageIgnoredWords && K(e) ? a`<uui-button
          compact
          look="outline"
          label=${`Ignore the word ${e.originalText} everywhere`}
          @click=${() => w(this, _).call(this, e.originalText)}
        >Ignore word</uui-button>` : c;
};
y = function() {
  return this._contentKey ? `${z}${this._contentKey}` : void 0;
};
$ = function() {
  const e = n(this, r, y).call(this);
  if (e)
    try {
      const s = sessionStorage.getItem(e);
      return s ? JSON.parse(s) : void 0;
    } catch {
      return;
    }
};
f = function(e, s) {
  const t = n(this, r, y).call(this);
  if (t)
    try {
      sessionStorage.setItem(t, JSON.stringify({ scannedAt: s, result: e }));
    } catch {
    }
};
k = function(e) {
  try {
    return new Date(e).toLocaleString();
  } catch {
    return e;
  }
};
S = function(e) {
  return a`
      <article class="page-card">
        <div class="page-header">
          <strong>${e.pageName}</strong>
          <span>${e.issueCount} issue${e.issueCount === 1 ? "" : "s"}</span>
        </div>
        <div class="page-meta">
          <span>${e.contentTypeAlias}</span>
          <a href=${e.editPath}>Open node</a>
        </div>
        <div class="issue-list">
          ${e.issues.map(
    (s) => a`
              <div class="issue-card">
                <div class="issue-topline">
                  <span class="issue-property">${s.propertyAlias}</span>
                  <span class="issue-type ${s.issueType}">${s.issueType}</span>
                  <span class="issue-source issue-source--${s.source.toLowerCase().replace(".", "-")}">${s.source}</span>
                </div>
                <p class="issue-message">${s.message}</p>
                ${s.originalText ? a`<p class="issue-snippet">Flagged: <span class="issue-flagged-text">${s.originalText}</span></p>` : c}
                <p class="issue-suggestion">Suggestion: <span class="issue-suggested-text">${s.suggestions[0] ?? "No suggestion provided"}</span></p>
                ${n(this, r, b).call(this, s)}
              </div>
            `
  )}
        </div>
      </article>
    `;
};
i.styles = I`
    :host {
      display: block;
      padding: var(--uui-size-layout-1);
    }

    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 12px;
      margin: 16px 0;
    }

    .summary-card,
    .page-card,
    .issue-card {
      border: 1px solid #d6dde5;
      border-radius: 10px;
      padding: 14px;
      background: #fff;
    }

    .summary-label {
      display: block;
      color: #53606c;
      font-size: 12px;
      margin-bottom: 6px;
      text-transform: uppercase;
    }

    .page-card {
      margin-top: 16px;
    }

    .page-header,
    .page-meta {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .issue-topline {
      display: grid;
      grid-template-columns: 1fr max-content max-content;
      align-items: center;
      gap: 12px;
    }

    .page-meta,
    .issue-message,
    .issue-snippet,
    .issue-suggestion {
      margin-top: 8px;
    }

    .page-meta,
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

    .issue-list {
      display: grid;
      gap: 12px;
      margin-top: 12px;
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

    .issue-card uui-button {
      margin-top: 8px;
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

    .warnings {
      margin: 16px 0 0;
      padding-left: 20px;
    }

    .error-message {
      color: #a61b1b;
      font-weight: 600;
    }
  `;
l([
  p()
], i.prototype, "_result", 2);
l([
  p()
], i.prototype, "_scannedAt", 2);
l([
  p()
], i.prototype, "_error", 2);
l([
  p()
], i.prototype, "_contentKey", 2);
l([
  p()
], i.prototype, "_isLoading", 2);
l([
  p()
], i.prototype, "_canManageIgnoredWords", 2);
i = l([
  E("grammar-checker-workspace-view")
], i);
const B = i;
export {
  i as GrammarCheckerWorkspaceViewElement,
  B as default
};
//# sourceMappingURL=grammar-checker-workspace-view.element-CdozSNBi.js.map
