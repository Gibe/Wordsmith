import { LitElement as y, nothing as c, html as l, css as _, property as p, customElement as z, state as S } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as M } from "@umbraco-cms/backoffice/element-api";
import { w as I } from "./wordsmith-styles-DOm0LlAo.js";
import { b as P, i as O } from "./fix-basket-BVviR5hL.js";
import { i as A } from "./scan-result.utils-COXQOHlq.js";
var L = Object.defineProperty, W = Object.getOwnPropertyDescriptor, f = (e, t, a, i) => {
  for (var s = i > 1 ? void 0 : i ? W(t, a) : t, o = e.length - 1, h; o >= 0; o--)
    (h = e[o]) && (s = (i ? h(t, a, s) : h(s)) || s);
  return i && s && L(t, a, s), s;
};
let g = class extends M(y) {
  constructor() {
    super(...arguments), this.count = 0, this.total = 0, this.applyLabel = "Review and apply";
  }
  render() {
    return this.count === 0 ? c : l`
      <div class="bar" role="region" aria-label="Fixes to apply">
        <span>
          <strong>${this.count} of ${this.total}</strong> fix${this.total === 1 ? "" : "es"} added
          ${this.pages !== void 0 ? l`<span class="muted">across ${this.pages} page${this.pages === 1 ? "" : "s"}</span>` : c}
        </span>
        <span class="actions">
          <uui-button label="Clear all added fixes" look="outline" @click=${() => this.dispatchEvent(new CustomEvent("clear"))}>Clear</uui-button>
          <uui-button
            label=${this.applyLabel}
            look="primary"
            color="positive"
            @click=${() => this.dispatchEvent(new CustomEvent("apply"))}
          >${this.applyLabel}</uui-button>
        </span>
      </div>
    `;
  }
};
g.styles = [
  I,
  _`
      /* Stays in view at the bottom of the scrolling page while fixes are being added. */
      :host {
        display: block;
        position: sticky;
        bottom: 0;
        z-index: 10;
        margin-top: var(--uui-size-layout-1);
      }

      .bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: var(--uui-size-space-4, 12px);
        padding: var(--uui-size-space-4, 12px) var(--uui-size-space-5, 16px);
        border: 1px solid var(--uui-color-border, #d6dde5);
        border-radius: var(--uui-border-radius, 3px);
        background: var(--uui-color-surface, #fff);
        box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.12);
      }

      .muted {
        margin-left: var(--uui-size-space-2, 6px);
        color: var(--uui-color-text-alt, #53606c);
      }
    `
];
f([
  p({ type: Number })
], g.prototype, "count", 2);
f([
  p({ type: Number })
], g.prototype, "total", 2);
f([
  p({ type: Number })
], g.prototype, "pages", 2);
f([
  p({ type: String, attribute: "apply-label" })
], g.prototype, "applyLabel", 2);
g = f([
  z("wordsmith-fix-bar")
], g);
function B(e) {
  if (!e)
    return [];
  const t = /* @__PURE__ */ new Map();
  return e.pages.flatMap(
    (a) => a.issues.map((i) => {
      const s = `${a.pageId}|${i.propertyAlias}|${i.offset}|${i.originalText}`, o = t.get(s) ?? 0;
      return t.set(s, o + 1), {
        id: o === 0 ? s : `${s}#${o}`,
        pageId: a.pageId,
        pageName: a.pageName,
        editPath: a.editPath,
        issue: i
      };
    })
  );
}
function Q(e, t) {
  const a = new Set(B(e).filter((s) => t.has(s.id)).map((s) => s.issue));
  if (a.size === 0)
    return e;
  const i = e.pages.flatMap((s) => {
    const o = s.issues.filter((h) => !a.has(h));
    return o.length === 0 ? [] : [{ ...s, issues: o, issueCount: o.length }];
  });
  return { ...e, pages: i, totalIssues: Math.max(0, e.totalIssues - a.size) };
}
function m(e, t) {
  return Math.max(1, Math.ceil(e / Math.max(1, t)));
}
function D(e, t, a) {
  const i = Math.max(1, a), s = Math.min(Math.max(1, t), m(e.length, i));
  return e.slice((s - 1) * i, s * i);
}
var R = Object.defineProperty, j = Object.getOwnPropertyDescriptor, C = (e) => {
  throw TypeError(e);
}, d = (e, t, a, i) => {
  for (var s = i > 1 ? void 0 : i ? j(t, a) : t, o = e.length - 1, h; o >= 0; o--)
    (h = e[o]) && (s = (i ? h(t, a, s) : h(s)) || s);
  return i && s && R(t, a, s), s;
}, E = (e, t, a) => t.has(e) || C("Cannot " + a), U = (e, t, a) => (E(e, t, "read from private field"), a ? a.call(e) : t.get(e)), w = (e, t, a) => t.has(e) ? C("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, a), r = (e, t, a) => (E(e, t, "access private method"), a), x, u, b, v, T, F, k, N;
function $(e) {
  return e.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
let n = class extends M(y) {
  constructor() {
    super(...arguments), w(this, u), this.rows = [], this.showPage = !1, this.canIgnore = !1, this.showFixes = !1, this.fixes = /* @__PURE__ */ new Map(), this.pageSize = 25, this._page = 1, this._choices = /* @__PURE__ */ new Map(), w(this, x, (e) => {
      this._page = e.target.current;
    });
  }
  willUpdate(e) {
    (e.has("rows") || e.has("pageSize")) && (this._page = Math.min(this._page, m(this.rows.length, this.pageSize)));
  }
  render() {
    if (this.rows.length === 0)
      return l`<p class="empty">No issues to show.</p>`;
    const e = m(this.rows.length, this.pageSize), t = Math.min(this._page, e), a = (t - 1) * this.pageSize + 1, i = Math.min(t * this.pageSize, this.rows.length);
    return l`
      <uui-table aria-label="Spelling and grammar issues">
        <uui-table-head>
          ${this.showPage ? l`<uui-table-head-cell>Page</uui-table-head-cell>` : c}
          <uui-table-head-cell>Field</uui-table-head-cell>
          <uui-table-head-cell>Type</uui-table-head-cell>
          <uui-table-head-cell>Source</uui-table-head-cell>
          <uui-table-head-cell>Flagged</uui-table-head-cell>
          <uui-table-head-cell>Suggestion</uui-table-head-cell>
          <uui-table-head-cell>Message</uui-table-head-cell>
          ${this.canIgnore || this.showFixes ? l`<uui-table-head-cell></uui-table-head-cell>` : c}
        </uui-table-head>
        ${D(this.rows, t, this.pageSize).map((s) => r(this, u, N).call(this, s))}
      </uui-table>
      ${e > 1 ? l`
            <div class="pagination">
              <span class="muted">Showing ${a}-${i} of ${this.rows.length} issues</span>
              <uui-pagination .total=${e} .current=${t} @change=${U(this, x)}></uui-pagination>
            </div>
          ` : c}
    `;
  }
};
x = /* @__PURE__ */ new WeakMap();
u = /* @__PURE__ */ new WeakSet();
b = function(e, t) {
  this.dispatchEvent(new CustomEvent(e, { detail: t, bubbles: !0, composed: !0 }));
};
v = function(e) {
  const t = P(e.issue), a = this.fixes.get(e.id) ?? this._choices.get(e.id);
  return a && t.includes(a) ? a : t[0];
};
T = function(e, t) {
  this._choices = new Map(this._choices).set(e.id, t), this.fixes.has(e.id) && r(this, u, b).call(this, "add-fix", { row: e, suggestion: t });
};
F = function(e) {
  const t = P(e.issue);
  if (this.showFixes && t.length > 1) {
    const a = r(this, u, v).call(this, e);
    return l`<uui-select
        label=${`Suggestion for ${e.issue.originalText}`}
        .options=${t.map((i) => ({ name: i, value: i, selected: i === a }))}
        @change=${(i) => r(this, u, T).call(this, e, i.target.value)}
      ></uui-select>`;
  }
  return t[0] ? l`<span class="suggested">${t[0]}</span>` : l`<span class="muted">-</span>`;
};
k = function(e) {
  const { issue: t } = e, a = this.fixes.has(e.id);
  return l`
      <uui-table-cell class="actions">
        ${this.showFixes && O(t) ? a ? l`<uui-button
                compact
                look="primary"
                color="positive"
                label=${`Remove the fix for ${t.originalText}`}
                @click=${() => r(this, u, b).call(this, "remove-fix", e.id)}
              ><uui-icon name="icon-check"></uui-icon> Added</uui-button>` : l`<uui-button
                compact
                look="outline"
                color="positive"
                label=${`Add the fix for ${t.originalText}`}
                @click=${() => r(this, u, b).call(this, "add-fix", { row: e, suggestion: r(this, u, v).call(this, e) })}
              >Add fix</uui-button>` : c}
        ${this.canIgnore && A(t) ? l`<uui-button
              compact
              look="outline"
              label=${`Ignore the word ${t.originalText} everywhere`}
              @click=${() => r(this, u, b).call(this, "ignore-word", t.originalText)}
            >Ignore word</uui-button>` : c}
      </uui-table-cell>
    `;
};
N = function(e) {
  const { issue: t } = e;
  return l`
      <uui-table-row>
        ${this.showPage ? l`<uui-table-cell><a href=${e.editPath}>${e.pageName}</a></uui-table-cell>` : c}
        <uui-table-cell class="field">${t.propertyAlias}</uui-table-cell>
        <uui-table-cell><span class="pill pill--${$(t.issueType)}">${t.issueType}</span></uui-table-cell>
        <uui-table-cell><span class="pill pill--source-${$(t.source)}">${t.source}</span></uui-table-cell>
        <uui-table-cell>${t.originalText ? l`<span class="flagged">${t.originalText}</span>` : c}</uui-table-cell>
        <uui-table-cell>${r(this, u, F).call(this, e)}</uui-table-cell>
        <uui-table-cell class="message">${t.message}</uui-table-cell>
        ${this.canIgnore || this.showFixes ? r(this, u, k).call(this, e) : c}
      </uui-table-row>
    `;
};
n.styles = [
  I,
  _`
      :host {
        display: block;
      }

      uui-table-cell,
      uui-table-head-cell {
        vertical-align: top;
      }

      .field {
        overflow-wrap: anywhere;
        color: var(--uui-color-text-alt, #53606c);
      }

      .message {
        white-space: normal;
        min-width: 220px;
      }

      .flagged,
      .suggested {
        font-family: Consolas, monospace;
        overflow-wrap: anywhere;
      }

      .flagged {
        color: var(--wordsmith-flagged);
        text-decoration: line-through;
        text-decoration-color: #a61b1b88;
      }

      .suggested {
        color: var(--wordsmith-suggested);
        font-weight: 700;
      }

      .muted {
        color: var(--uui-color-text-alt, #53606c);
      }

      .actions {
        white-space: nowrap;
      }

      .actions uui-button + uui-button {
        margin-left: var(--uui-size-space-2, 6px);
      }

      uui-select {
        min-width: 140px;
      }

      .empty {
        margin: 0;
        padding: var(--uui-size-space-5, 16px);
        color: var(--uui-color-text-alt, #53606c);
      }

      .pagination {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: var(--uui-size-space-3, 8px);
        padding: var(--uui-size-space-4, 12px) var(--uui-size-space-5, 16px);
      }
    `
];
d([
  p({ attribute: !1 })
], n.prototype, "rows", 2);
d([
  p({ type: Boolean, attribute: "show-page" })
], n.prototype, "showPage", 2);
d([
  p({ type: Boolean, attribute: "can-ignore" })
], n.prototype, "canIgnore", 2);
d([
  p({ type: Boolean, attribute: "show-fixes" })
], n.prototype, "showFixes", 2);
d([
  p({ attribute: !1 })
], n.prototype, "fixes", 2);
d([
  p({ type: Number, attribute: "page-size" })
], n.prototype, "pageSize", 2);
d([
  S()
], n.prototype, "_page", 2);
d([
  S()
], n.prototype, "_choices", 2);
n = d([
  z("wordsmith-issues-table")
], n);
export {
  B as f,
  Q as w
};
//# sourceMappingURL=issues-table.element-BpojkcRZ.js.map
