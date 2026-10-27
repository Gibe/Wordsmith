import { LitElement as T, html as l, nothing as h, css as P, property as p, state as $, customElement as C } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as F } from "@umbraco-cms/backoffice/element-api";
import { b as v, i as E } from "./fix-basket-BVviR5hL.js";
import { i as k } from "./scan-result.utils-COXQOHlq.js";
import { w as A } from "./wordsmith-styles-DOm0LlAo.js";
function N(e) {
  if (!e)
    return [];
  const t = /* @__PURE__ */ new Map();
  return e.pages.flatMap(
    (s) => s.issues.map((a) => {
      const i = `${s.pageId}|${a.propertyAlias}|${a.offset}|${a.originalText}`, n = t.get(i) ?? 0;
      return t.set(i, n + 1), {
        id: n === 0 ? i : `${i}#${n}`,
        pageId: s.pageId,
        pageName: s.pageName,
        editPath: s.editPath,
        issue: a
      };
    })
  );
}
function H(e, t) {
  const s = new Set(N(e).filter((i) => t.has(i.id)).map((i) => i.issue));
  if (s.size === 0)
    return e;
  const a = e.pages.flatMap((i) => {
    const n = i.issues.filter((g) => !s.has(g));
    return n.length === 0 ? [] : [{ ...i, issues: n, issueCount: n.length }];
  });
  return { ...e, pages: a, totalIssues: Math.max(0, e.totalIssues - s.size) };
}
function f(e, t) {
  return Math.max(1, Math.ceil(e / Math.max(1, t)));
}
function W(e, t, s) {
  const a = Math.max(1, s), i = Math.min(Math.max(1, t), f(e.length, a));
  return e.slice((i - 1) * a, i * a);
}
var O = Object.defineProperty, B = Object.getOwnPropertyDescriptor, _ = (e) => {
  throw TypeError(e);
}, c = (e, t, s, a) => {
  for (var i = a > 1 ? void 0 : a ? B(t, s) : t, n = e.length - 1, g; n >= 0; n--)
    (g = e[n]) && (i = (a ? g(t, s, i) : g(i)) || i);
  return a && i && O(t, s, i), i;
}, y = (e, t, s) => t.has(e) || _("Cannot " + s), D = (e, t, s) => (y(e, t, "read from private field"), s ? s.call(e) : t.get(e)), w = (e, t, s) => t.has(e) ? _("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, s), r = (e, t, s) => (y(e, t, "access private method"), s), b, o, d, m, S, M, z, I;
function x(e) {
  return e.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
let u = class extends F(T) {
  constructor() {
    super(...arguments), w(this, o), this.rows = [], this.showPage = !1, this.canIgnore = !1, this.showFixes = !1, this.fixes = /* @__PURE__ */ new Map(), this.pageSize = 25, this._page = 1, this._choices = /* @__PURE__ */ new Map(), w(this, b, (e) => {
      this._page = e.target.current;
    });
  }
  willUpdate(e) {
    (e.has("rows") || e.has("pageSize")) && (this._page = Math.min(this._page, f(this.rows.length, this.pageSize)));
  }
  render() {
    if (this.rows.length === 0)
      return l`<p class="empty">No issues to show.</p>`;
    const e = f(this.rows.length, this.pageSize), t = Math.min(this._page, e), s = (t - 1) * this.pageSize + 1, a = Math.min(t * this.pageSize, this.rows.length);
    return l`
      <uui-table aria-label="Spelling and grammar issues">
        <uui-table-head>
          ${this.showPage ? l`<uui-table-head-cell>Page</uui-table-head-cell>` : h}
          <uui-table-head-cell>Field</uui-table-head-cell>
          <uui-table-head-cell>Type</uui-table-head-cell>
          <uui-table-head-cell>Source</uui-table-head-cell>
          <uui-table-head-cell>Flagged</uui-table-head-cell>
          <uui-table-head-cell>Suggestion</uui-table-head-cell>
          <uui-table-head-cell>Message</uui-table-head-cell>
          ${this.canIgnore || this.showFixes ? l`<uui-table-head-cell></uui-table-head-cell>` : h}
        </uui-table-head>
        ${W(this.rows, t, this.pageSize).map((i) => r(this, o, I).call(this, i))}
      </uui-table>
      ${e > 1 ? l`
            <div class="pagination">
              <span class="muted">Showing ${s}-${a} of ${this.rows.length} issues</span>
              <uui-pagination .total=${e} .current=${t} @change=${D(this, b)}></uui-pagination>
            </div>
          ` : h}
    `;
  }
};
b = /* @__PURE__ */ new WeakMap();
o = /* @__PURE__ */ new WeakSet();
d = function(e, t) {
  this.dispatchEvent(new CustomEvent(e, { detail: t, bubbles: !0, composed: !0 }));
};
m = function(e) {
  const t = v(e.issue), s = this.fixes.get(e.id) ?? this._choices.get(e.id);
  return s && t.includes(s) ? s : t[0];
};
S = function(e, t) {
  this._choices = new Map(this._choices).set(e.id, t), this.fixes.has(e.id) && r(this, o, d).call(this, "add-fix", { row: e, suggestion: t });
};
M = function(e) {
  const t = v(e.issue);
  if (this.showFixes && t.length > 1) {
    const s = r(this, o, m).call(this, e);
    return l`<uui-select
        label=${`Suggestion for ${e.issue.originalText}`}
        .options=${t.map((a) => ({ name: a, value: a, selected: a === s }))}
        @change=${(a) => r(this, o, S).call(this, e, a.target.value)}
      ></uui-select>`;
  }
  return t[0] ? l`<span class="suggested">${t[0]}</span>` : l`<span class="muted">-</span>`;
};
z = function(e) {
  const { issue: t } = e, s = this.fixes.has(e.id);
  return l`
      <uui-table-cell class="actions">
        ${this.showFixes && E(t) ? s ? l`<uui-button
                compact
                look="primary"
                color="positive"
                label=${`Remove the fix for ${t.originalText}`}
                @click=${() => r(this, o, d).call(this, "remove-fix", e.id)}
              ><uui-icon name="icon-check"></uui-icon> Added</uui-button>` : l`<uui-button
                compact
                look="outline"
                color="positive"
                label=${`Add the fix for ${t.originalText}`}
                @click=${() => r(this, o, d).call(this, "add-fix", { row: e, suggestion: r(this, o, m).call(this, e) })}
              >Add fix</uui-button>` : h}
        ${this.canIgnore && k(t) ? l`<uui-button
              compact
              look="outline"
              label=${`Ignore the word ${t.originalText} everywhere`}
              @click=${() => r(this, o, d).call(this, "ignore-word", t.originalText)}
            >Ignore word</uui-button>` : h}
      </uui-table-cell>
    `;
};
I = function(e) {
  const { issue: t } = e;
  return l`
      <uui-table-row>
        ${this.showPage ? l`<uui-table-cell><a href=${e.editPath}>${e.pageName}</a></uui-table-cell>` : h}
        <uui-table-cell class="field">${t.propertyAlias}</uui-table-cell>
        <uui-table-cell><span class="pill pill--${x(t.issueType)}">${t.issueType}</span></uui-table-cell>
        <uui-table-cell><span class="pill pill--source-${x(t.source)}">${t.source}</span></uui-table-cell>
        <uui-table-cell>${t.originalText ? l`<span class="flagged">${t.originalText}</span>` : h}</uui-table-cell>
        <uui-table-cell>${r(this, o, M).call(this, e)}</uui-table-cell>
        <uui-table-cell class="message">${t.message}</uui-table-cell>
        ${this.canIgnore || this.showFixes ? r(this, o, z).call(this, e) : h}
      </uui-table-row>
    `;
};
u.styles = [
  A,
  P`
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
c([
  p({ attribute: !1 })
], u.prototype, "rows", 2);
c([
  p({ type: Boolean, attribute: "show-page" })
], u.prototype, "showPage", 2);
c([
  p({ type: Boolean, attribute: "can-ignore" })
], u.prototype, "canIgnore", 2);
c([
  p({ type: Boolean, attribute: "show-fixes" })
], u.prototype, "showFixes", 2);
c([
  p({ attribute: !1 })
], u.prototype, "fixes", 2);
c([
  p({ type: Number, attribute: "page-size" })
], u.prototype, "pageSize", 2);
c([
  $()
], u.prototype, "_page", 2);
c([
  $()
], u.prototype, "_choices", 2);
u = c([
  C("wordsmith-issues-table")
], u);
export {
  N as f,
  H as w
};
//# sourceMappingURL=issues-table.element-BI-HX6Rn.js.map
