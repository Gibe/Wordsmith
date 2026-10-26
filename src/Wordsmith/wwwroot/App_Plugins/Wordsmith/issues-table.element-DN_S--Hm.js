import { LitElement as y, html as i, nothing as r, css as x, property as c, state as S, customElement as z } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as I } from "@umbraco-cms/backoffice/element-api";
import { i as M } from "./scan-result.utils-COXQOHlq.js";
import { w as P } from "./wordsmith-styles-BCo4Vcgo.js";
function B(a) {
  return a ? a.pages.flatMap(
    (e) => e.issues.map((t, l) => ({
      id: `${e.pageId}:${l}`,
      pageId: e.pageId,
      pageName: e.pageName,
      editPath: e.editPath,
      issue: t
    }))
  ) : [];
}
function g(a, e) {
  return Math.max(1, Math.ceil(a / Math.max(1, e)));
}
function T(a, e, t) {
  const l = Math.max(1, t), s = Math.min(Math.max(1, e), g(a.length, l));
  return a.slice((s - 1) * l, s * l);
}
var C = Object.defineProperty, E = Object.getOwnPropertyDescriptor, f = (a) => {
  throw TypeError(a);
}, o = (a, e, t, l) => {
  for (var s = l > 1 ? void 0 : l ? E(e, t) : e, p = a.length - 1, h; p >= 0; p--)
    (h = a[p]) && (s = (l ? h(e, t, s) : h(s)) || s);
  return l && s && C(e, t, s), s;
}, w = (a, e, t) => e.has(a) || f("Cannot " + t), N = (a, e, t) => (w(a, e, "read from private field"), t ? t.call(a) : e.get(a)), b = (a, e, t) => e.has(a) ? f("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(a) : e.set(a, t), v = (a, e, t) => (w(a, e, "access private method"), t), d, n, $, _;
function m(a) {
  return a.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
let u = class extends I(y) {
  constructor() {
    super(...arguments), b(this, n), this.rows = [], this.showPage = !1, this.canIgnore = !1, this.pageSize = 25, this._page = 1, b(this, d, (a) => {
      this._page = a.target.current;
    });
  }
  willUpdate(a) {
    (a.has("rows") || a.has("pageSize")) && (this._page = Math.min(this._page, g(this.rows.length, this.pageSize)));
  }
  render() {
    if (this.rows.length === 0)
      return i`<p class="empty">No issues to show.</p>`;
    const a = g(this.rows.length, this.pageSize), e = Math.min(this._page, a), t = (e - 1) * this.pageSize + 1, l = Math.min(e * this.pageSize, this.rows.length);
    return i`
      <uui-table aria-label="Spelling and grammar issues">
        <uui-table-head>
          ${this.showPage ? i`<uui-table-head-cell>Page</uui-table-head-cell>` : r}
          <uui-table-head-cell>Field</uui-table-head-cell>
          <uui-table-head-cell>Type</uui-table-head-cell>
          <uui-table-head-cell>Source</uui-table-head-cell>
          <uui-table-head-cell>Flagged</uui-table-head-cell>
          <uui-table-head-cell>Suggestion</uui-table-head-cell>
          <uui-table-head-cell>Message</uui-table-head-cell>
          ${this.canIgnore ? i`<uui-table-head-cell></uui-table-head-cell>` : r}
        </uui-table-head>
        ${T(this.rows, e, this.pageSize).map((s) => v(this, n, _).call(this, s))}
      </uui-table>
      ${a > 1 ? i`
            <div class="pagination">
              <span class="muted">Showing ${t}-${l} of ${this.rows.length} issues</span>
              <uui-pagination .total=${a} .current=${e} @change=${N(this, d)}></uui-pagination>
            </div>
          ` : r}
    `;
  }
};
d = /* @__PURE__ */ new WeakMap();
n = /* @__PURE__ */ new WeakSet();
$ = function(a) {
  this.dispatchEvent(new CustomEvent("ignore-word", { detail: a, bubbles: !0, composed: !0 }));
};
_ = function(a) {
  const { issue: e } = a;
  return i`
      <uui-table-row>
        ${this.showPage ? i`<uui-table-cell><a href=${a.editPath}>${a.pageName}</a></uui-table-cell>` : r}
        <uui-table-cell class="field">${e.propertyAlias}</uui-table-cell>
        <uui-table-cell><span class="pill pill--${m(e.issueType)}">${e.issueType}</span></uui-table-cell>
        <uui-table-cell><span class="pill pill--source-${m(e.source)}">${e.source}</span></uui-table-cell>
        <uui-table-cell>${e.originalText ? i`<span class="flagged">${e.originalText}</span>` : r}</uui-table-cell>
        <uui-table-cell>${e.suggestions[0] ? i`<span class="suggested">${e.suggestions[0]}</span>` : i`<span class="muted">-</span>`}</uui-table-cell>
        <uui-table-cell class="message">${e.message}</uui-table-cell>
        ${this.canIgnore ? i`<uui-table-cell>
              ${M(e) ? i`<uui-button
                    compact
                    look="outline"
                    label=${`Ignore the word ${e.originalText} everywhere`}
                    @click=${() => v(this, n, $).call(this, e.originalText)}
                  >Ignore word</uui-button>` : r}
            </uui-table-cell>` : r}
      </uui-table-row>
    `;
};
u.styles = [
  P,
  x`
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
o([
  c({ attribute: !1 })
], u.prototype, "rows", 2);
o([
  c({ type: Boolean, attribute: "show-page" })
], u.prototype, "showPage", 2);
o([
  c({ type: Boolean, attribute: "can-ignore" })
], u.prototype, "canIgnore", 2);
o([
  c({ type: Number, attribute: "page-size" })
], u.prototype, "pageSize", 2);
o([
  S()
], u.prototype, "_page", 2);
u = o([
  z("wordsmith-issues-table")
], u);
export {
  B as f
};
//# sourceMappingURL=issues-table.element-DN_S--Hm.js.map
