import { LitElement as P, nothing as r, html as o, css as k, property as h, customElement as A, state as C } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as F } from "@umbraco-cms/backoffice/element-api";
import { w as E } from "./wordsmith-styles-DOm0LlAo.js";
import { i as _, a as T } from "./fix-basket-DBfkszst.js";
import { i as U } from "./scan-result.utils-COXQOHlq.js";
var j = Object.defineProperty, H = Object.getOwnPropertyDescriptor, m = (e, t, i, s) => {
  for (var a = s > 1 ? void 0 : s ? H(t, i) : t, n = e.length - 1, c; n >= 0; n--)
    (c = e[n]) && (a = (s ? c(t, i, a) : c(a)) || a);
  return s && a && j(t, i, a), a;
};
let g = class extends F(P) {
  constructor() {
    super(...arguments), this.count = 0, this.total = 0, this.applyLabel = "Review and apply";
  }
  render() {
    return this.count === 0 ? r : o`
      <div class="bar" role="region" aria-label="Fixes to apply">
        <span>
          <strong>${this.count} of ${this.total}</strong> fix${this.total === 1 ? "" : "es"} added
          ${this.pages !== void 0 ? o`<span class="muted">across ${this.pages} page${this.pages === 1 ? "" : "s"}</span>` : r}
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
  E,
  k`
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
m([
  h({ type: Number })
], g.prototype, "count", 2);
m([
  h({ type: Number })
], g.prototype, "total", 2);
m([
  h({ type: Number })
], g.prototype, "pages", 2);
m([
  h({ type: String, attribute: "apply-label" })
], g.prototype, "applyLabel", 2);
g = m([
  A("wordsmith-fix-bar")
], g);
function N(e) {
  if (!e)
    return [];
  const t = /* @__PURE__ */ new Map();
  return e.pages.flatMap(
    (i) => i.issues.map((s) => {
      const a = `${i.pageId}|${s.propertyAlias}|${s.offset}|${s.originalText}`, n = t.get(a) ?? 0;
      return t.set(a, n + 1), {
        id: n === 0 ? a : `${a}#${n}`,
        pageId: i.pageId,
        pageName: i.pageName,
        editPath: i.editPath,
        issue: s
      };
    })
  );
}
function te(e, t) {
  const i = new Set(N(e).filter((a) => t.has(a.id)).map((a) => a.issue));
  if (i.size === 0)
    return e;
  const s = e.pages.flatMap((a) => {
    const n = a.issues.filter((c) => !i.has(c));
    return n.length === 0 ? [] : [{ ...a, issues: n, issueCount: n.length }];
  });
  return { ...e, pages: s, totalIssues: Math.max(0, e.totalIssues - i.size) };
}
function ie(e, t) {
  if (t.size === 0)
    return e;
  const i = /* @__PURE__ */ new Map();
  for (const s of N(e))
    t.has(s.id) && i.set(s.issue, { ...s.issue, occurrenceIndex: t.get(s.id) });
  return {
    ...e,
    pages: e.pages.map((s) => ({ ...s, issues: s.issues.map((a) => i.get(a) ?? a) }))
  };
}
function v(e, t) {
  return Math.max(1, Math.ceil(e / Math.max(1, t)));
}
function Y(e, t, i) {
  const s = Math.max(1, i), a = Math.min(Math.max(1, t), v(e.length, s));
  return e.slice((a - 1) * s, a * s);
}
var q = Object.defineProperty, J = Object.getOwnPropertyDescriptor, O = (e) => {
  throw TypeError(e);
}, d = (e, t, i, s) => {
  for (var a = s > 1 ? void 0 : s ? J(t, i) : t, n = e.length - 1, c; n >= 0; n--)
    (c = e[n]) && (a = (s ? c(t, i, a) : c(a)) || a);
  return s && a && q(t, i, a), a;
}, I = (e, t, i) => t.has(e) || O("Cannot " + i), z = (e, t, i) => (I(e, t, "read from private field"), i ? i.call(e) : t.get(e)), $ = (e, t, i) => t.has(e) ? O("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, i), K = (e, t, i, s) => (I(e, t, "write to private field"), t.set(e, i), i), u = (e, t, i) => (I(e, t, "access private method"), i), b, y, l, f, x, w, M, W, L, B, R, D, G;
function S(e) {
  return e.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
let p = class extends F(P) {
  constructor() {
    super(...arguments), $(this, l), this.rows = [], this.showPage = !1, this.canIgnore = !1, this.showFixes = !1, this.fixes = /* @__PURE__ */ new Map(), this.pageSize = 25, this._page = 1, $(this, b, /* @__PURE__ */ new Map()), this._choices = /* @__PURE__ */ new Map(), $(this, y, (e) => {
      this._page = e.target.current;
    });
  }
  willUpdate(e) {
    if (e.has("rows")) {
      const t = /* @__PURE__ */ new Map();
      for (const i of this.rows.filter((s) => _(s.issue)))
        t.set(i.pageId, [...t.get(i.pageId) ?? [], i]);
      K(this, b, t);
    }
    (e.has("rows") || e.has("pageSize")) && (this._page = Math.min(this._page, v(this.rows.length, this.pageSize)));
  }
  render() {
    if (this.rows.length === 0)
      return o`<p class="empty">No issues to show.</p>`;
    const e = v(this.rows.length, this.pageSize), t = Math.min(this._page, e), i = (t - 1) * this.pageSize + 1, s = Math.min(t * this.pageSize, this.rows.length);
    return o`
      <uui-table aria-label="Spelling and grammar issues">
        <uui-table-head>
          ${this.showPage ? o`<uui-table-head-cell>Page</uui-table-head-cell>` : r}
          <uui-table-head-cell>Field</uui-table-head-cell>
          <uui-table-head-cell>Type</uui-table-head-cell>
          <uui-table-head-cell>Source</uui-table-head-cell>
          <uui-table-head-cell>Flagged</uui-table-head-cell>
          <uui-table-head-cell>Suggestion</uui-table-head-cell>
          <uui-table-head-cell>Message</uui-table-head-cell>
          ${this.canIgnore || this.showFixes ? u(this, l, G).call(this) : r}
        </uui-table-head>
        ${Y(this.rows, t, this.pageSize).map((a, n, c) => o`
          ${this.showPage && (n === 0 || c[n - 1].pageId !== a.pageId) ? u(this, l, R).call(this, a) : r}
          ${u(this, l, D).call(this, a)}
        `)}
      </uui-table>
      ${e > 1 ? o`
            <div class="pagination">
              <span class="muted">Showing ${i}-${s} of ${this.rows.length} issues</span>
              <uui-pagination .total=${e} .current=${t} @change=${z(this, y)}></uui-pagination>
            </div>
          ` : r}
    `;
  }
};
b = /* @__PURE__ */ new WeakMap();
y = /* @__PURE__ */ new WeakMap();
l = /* @__PURE__ */ new WeakSet();
f = function(e, t) {
  this.dispatchEvent(new CustomEvent(e, { detail: t, bubbles: !0, composed: !0 }));
};
x = function(e) {
  const t = T(e.issue), i = this.fixes.get(e.id) ?? this._choices.get(e.id);
  return i && t.includes(i) ? i : t[0];
};
w = function(e) {
  return e.filter((t) => _(t.issue) && !this.fixes.has(t.id)).map((t) => ({ row: t, suggestion: u(this, l, x).call(this, t) }));
};
M = function(e) {
  const t = u(this, l, w).call(this, e);
  t.length > 0 && u(this, l, f).call(this, "add-fixes", t);
};
W = function(e, t) {
  this._choices = new Map(this._choices).set(e.id, t), this.fixes.has(e.id) && u(this, l, f).call(this, "add-fix", { row: e, suggestion: t });
};
L = function(e) {
  const t = T(e.issue);
  if (this.showFixes && t.length > 1) {
    const i = u(this, l, x).call(this, e);
    return o`<uui-select
        label=${`Suggestion for ${e.issue.originalText}`}
        .options=${t.map((s) => ({ name: s, value: s, selected: s === i }))}
        @change=${(s) => u(this, l, W).call(this, e, s.target.value)}
      ></uui-select>`;
  }
  return t[0] ? o`<span class="suggested">${t[0]}</span>` : o`<span class="muted">-</span>`;
};
B = function(e) {
  const { issue: t } = e, i = this.fixes.has(e.id);
  return o`
      <uui-table-cell class="actions">
        ${this.showFixes && _(t) ? i ? o`<uui-button
                compact
                look="primary"
                color="positive"
                label=${`Remove the fix for ${t.originalText}`}
                @click=${() => u(this, l, f).call(this, "remove-fix", e.id)}
              ><uui-icon name="icon-check"></uui-icon> Added</uui-button>` : o`<uui-button
                compact
                look="outline"
                color="positive"
                label=${`Add the fix for ${t.originalText}`}
                @click=${() => u(this, l, f).call(this, "add-fix", { row: e, suggestion: u(this, l, x).call(this, e) })}
              >Add fix</uui-button>` : r}
        ${this.canIgnore && U(t) ? o`<uui-button
              compact
              look="outline"
              label=${`Ignore the word ${t.originalText} everywhere`}
              @click=${() => u(this, l, f).call(this, "ignore-word", t.originalText)}
            >Ignore word</uui-button>` : r}
      </uui-table-cell>
    `;
};
R = function(e) {
  const t = z(this, b).get(e.pageId) ?? [];
  if (!this.showFixes || t.length < 2)
    return r;
  const i = u(this, l, w).call(this, t).length;
  return o`
      <uui-table-row class="page-group">
        <uui-table-cell><a href=${e.editPath}>${e.pageName}</a></uui-table-cell>
        <uui-table-cell></uui-table-cell>
        <uui-table-cell></uui-table-cell>
        <uui-table-cell></uui-table-cell>
        <uui-table-cell></uui-table-cell>
        <uui-table-cell></uui-table-cell>
        <uui-table-cell></uui-table-cell>
        <uui-table-cell class="actions">
          <uui-button
            compact
            look="outline"
            color="positive"
            label=${`Add all the fixes on ${e.pageName}`}
            ?disabled=${i === 0}
            @click=${() => u(this, l, M).call(this, t)}
          >${i === 0 ? "All added" : `Add all ${i}`}</uui-button>
        </uui-table-cell>
      </uui-table-row>
    `;
};
D = function(e) {
  const { issue: t } = e;
  return o`
      <uui-table-row>
        ${this.showPage ? o`<uui-table-cell><a href=${e.editPath}>${e.pageName}</a></uui-table-cell>` : r}
        <uui-table-cell class="field">${t.propertyAlias}</uui-table-cell>
        <uui-table-cell><span class="pill pill--${S(t.issueType)}">${t.issueType}</span></uui-table-cell>
        <uui-table-cell><span class="pill pill--source-${S(t.source)}">${t.source}</span></uui-table-cell>
        <uui-table-cell>${t.originalText ? o`<span class="flagged">${t.originalText}</span>` : r}</uui-table-cell>
        <uui-table-cell>${u(this, l, L).call(this, e)}</uui-table-cell>
        <uui-table-cell class="message">${t.message}</uui-table-cell>
        ${this.canIgnore || this.showFixes ? u(this, l, B).call(this, e) : r}
      </uui-table-row>
    `;
};
G = function() {
  const e = this.showFixes ? u(this, l, w).call(this, this.rows).length : 0;
  return o`
      <uui-table-head-cell class="actions">
        ${this.showFixes && z(this, b).size > 0 ? o`<uui-button
              compact
              look="outline"
              color="positive"
              label="Add all the fixes in this report"
              ?disabled=${e === 0}
              @click=${() => u(this, l, M).call(this, this.rows)}
            >${e === 0 ? "All added" : `Add all ${e}`}</uui-button>` : r}
      </uui-table-head-cell>
    `;
};
p.styles = [
  E,
  k`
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

      .page-group {
        background: var(--uui-color-surface-alt, #f3f5f7);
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
  h({ attribute: !1 })
], p.prototype, "rows", 2);
d([
  h({ type: Boolean, attribute: "show-page" })
], p.prototype, "showPage", 2);
d([
  h({ type: Boolean, attribute: "can-ignore" })
], p.prototype, "canIgnore", 2);
d([
  h({ type: Boolean, attribute: "show-fixes" })
], p.prototype, "showFixes", 2);
d([
  h({ attribute: !1 })
], p.prototype, "fixes", 2);
d([
  h({ type: Number, attribute: "page-size" })
], p.prototype, "pageSize", 2);
d([
  C()
], p.prototype, "_page", 2);
d([
  C()
], p.prototype, "_choices", 2);
p = d([
  A("wordsmith-issues-table")
], p);
export {
  ie as a,
  N as f,
  te as w
};
//# sourceMappingURL=issues-table.element-Aw_Ytzmr.js.map
