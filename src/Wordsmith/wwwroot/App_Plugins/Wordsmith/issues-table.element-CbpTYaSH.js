import { LitElement as P, nothing as c, html as o, css as M, property as h, customElement as I, repeat as le, state as G } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as A } from "@umbraco-cms/backoffice/element-api";
import { w as E } from "./wordsmith-styles-DOm0LlAo.js";
import { d as oe } from "./fix-locator-CAFBjCCP.js";
import { i as F, a as U } from "./fix-basket-DBfkszst.js";
import { i as ne } from "./scan-result.utils-COXQOHlq.js";
var re = Object.defineProperty, ue = Object.getOwnPropertyDescriptor, m = (e, t, s, a) => {
  for (var i = a > 1 ? void 0 : a ? ue(t, s) : t, l = e.length - 1, r; l >= 0; l--)
    (r = e[l]) && (i = (a ? r(t, s, i) : r(i)) || i);
  return a && i && re(t, s, i), i;
};
let g = class extends A(P) {
  constructor() {
    super(...arguments), this.count = 0, this.total = 0, this.applyLabel = "Review and apply";
  }
  render() {
    return this.count === 0 ? c : o`
      <div class="bar" role="region" aria-label="Fixes to apply">
        <span>
          <strong>${this.count} of ${this.total}</strong> fix${this.total === 1 ? "" : "es"} added
          ${this.pages !== void 0 ? o`<span class="muted">across ${this.pages} page${this.pages === 1 ? "" : "s"}</span>` : c}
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
  M`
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
  I("wordsmith-fix-bar")
], g);
const ce = /^Skipped (grammar|spell) check for (.*) \((\d+)\)\/(.*?): (.*)$/s;
function pe(e) {
  const t = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map();
  for (const a of e) {
    const i = ce.exec(a);
    if (!i) {
      const L = `other|${a}`;
      t.has(L) || t.set(L, { kind: "other", message: a, targets: [], fieldCount: 0, pageCount: 0 });
      continue;
    }
    const [, l, r, ae, ie, N] = i, D = l === "grammar" ? "grammar" : "spelling", v = `${D}|${N}`, w = t.get(v) ?? { kind: D, message: N, targets: [], fieldCount: 0, pageCount: 0 };
    w.targets.push({ page: r, field: ie }), w.fieldCount++, t.set(v, w);
    const z = s.get(v) ?? /* @__PURE__ */ new Set();
    z.add(`${r}|${ae}`), s.set(v, z), w.pageCount = z.size;
  }
  return [...t.values()];
}
var he = Object.defineProperty, de = Object.getOwnPropertyDescriptor, j = (e) => {
  throw TypeError(e);
}, H = (e, t, s, a) => {
  for (var i = a > 1 ? void 0 : a ? de(t, s) : t, l = e.length - 1, r; l >= 0; l--)
    (r = e[l]) && (i = (a ? r(t, s, i) : r(i)) || i);
  return a && i && he(t, s, i), i;
}, ge = (e, t, s) => t.has(e) || j("Cannot " + s), fe = (e, t, s) => t.has(e) ? j("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, s), Y = (e, t, s) => (ge(e, t, "access private method"), s), x, q, J;
function B(e, t) {
  return `${e} ${t}${e === 1 ? "" : "s"}`;
}
let $ = class extends A(P) {
  constructor() {
    super(...arguments), fe(this, x), this.warnings = [];
  }
  render() {
    const e = pe(this.warnings);
    return e.length === 0 ? c : o`<div class="warnings" role="status">${e.map((t) => Y(this, x, J).call(this, t))}</div>`;
  }
};
x = /* @__PURE__ */ new WeakSet();
q = function(e) {
  return e.kind === "other" ? e.message : `${e.kind === "grammar" ? "Grammar check" : "Spell check"} skipped for ${B(e.fieldCount, "field")} on ${B(e.pageCount, "page")}`;
};
J = function(e) {
  return o`
      <div class="warning">
        <uui-icon name="icon-alert"></uui-icon>
        <div class="body">
          <strong>${Y(this, x, q).call(this, e)}</strong>
          ${e.kind === "other" ? c : o`<p class="reason">${e.message}</p>`}
          ${e.targets.length > 0 ? o`
                <details>
                  <summary>Show ${e.targets.length === 1 ? "which field" : "which fields"}</summary>
                  <ul>
                    ${e.targets.map((t) => o`<li>${t.page}: ${oe(t.field)}</li>`)}
                  </ul>
                </details>
              ` : c}
        </div>
      </div>
    `;
};
$.styles = [
  E,
  M`
      :host {
        display: block;
      }

      .warnings {
        display: grid;
        gap: var(--uui-size-space-3, 8px);
      }

      .warning {
        display: flex;
        gap: var(--uui-size-space-3, 8px);
        padding: var(--uui-size-space-4, 12px) var(--uui-size-space-5, 16px);
        border-left: 4px solid var(--uui-color-warning, #fbd142);
        border-radius: var(--uui-border-radius, 3px);
        background: color-mix(in srgb, var(--uui-color-warning, #fbd142) 14%, var(--uui-color-surface, #fff));
      }

      uui-icon {
        flex: none;
        margin-top: 2px;
        color: var(--uui-color-warning-standalone, #9e6a00);
      }

      .body {
        min-width: 0;
      }

      .reason {
        margin: var(--uui-size-space-1, 3px) 0 0;
        font-size: 13px;
        color: var(--uui-color-text-alt, #53606c);
        overflow-wrap: anywhere;
      }

      details {
        margin-top: var(--uui-size-space-2, 6px);
        font-size: 13px;
      }

      summary {
        cursor: pointer;
        color: var(--uui-color-interactive, #1b264f);
      }

      ul {
        margin: var(--uui-size-space-2, 6px) 0 0;
        padding-left: 20px;
        max-height: 200px;
        overflow-y: auto;
      }
    `
];
H([
  h({ attribute: !1 })
], $.prototype, "warnings", 2);
$ = H([
  I("wordsmith-warnings")
], $);
function K(e) {
  if (!e)
    return [];
  const t = /* @__PURE__ */ new Map();
  return e.pages.flatMap(
    (s) => s.issues.map((a) => {
      const i = `${s.pageId}|${a.propertyAlias}|${a.offset}|${a.originalText}`, l = t.get(i) ?? 0;
      return t.set(i, l + 1), {
        id: l === 0 ? i : `${i}#${l}`,
        pageId: s.pageId,
        pageName: s.pageName,
        editPath: s.editPath,
        issue: a
      };
    })
  );
}
function Se(e, t) {
  const s = new Set(K(e).filter((i) => t.has(i.id)).map((i) => i.issue));
  if (s.size === 0)
    return e;
  const a = e.pages.flatMap((i) => {
    const l = i.issues.filter((r) => !s.has(r));
    return l.length === 0 ? [] : [{ ...i, issues: l, issueCount: l.length }];
  });
  return { ...e, pages: a, totalIssues: Math.max(0, e.totalIssues - s.size) };
}
function Ce(e, t) {
  if (t.size === 0)
    return e;
  const s = /* @__PURE__ */ new Map();
  for (const a of K(e))
    t.has(a.id) && s.set(a.issue, { ...a.issue, occurrenceIndex: t.get(a.id) });
  return {
    ...e,
    pages: e.pages.map((a) => ({ ...a, issues: a.issues.map((i) => s.get(i) ?? i) }))
  };
}
function S(e, t) {
  return Math.max(1, Math.ceil(e / Math.max(1, t)));
}
function be(e, t, s) {
  const a = Math.max(1, s), i = Math.min(Math.max(1, t), S(e.length, a));
  return e.slice((i - 1) * a, i * a);
}
var me = Object.defineProperty, ve = Object.getOwnPropertyDescriptor, Q = (e) => {
  throw TypeError(e);
}, d = (e, t, s, a) => {
  for (var i = a > 1 ? void 0 : a ? ve(t, s) : t, l = e.length - 1, r; l >= 0; l--)
    (r = e[l]) && (i = (a ? r(t, s, i) : r(i)) || i);
  return a && i && me(t, s, i), i;
}, T = (e, t, s) => t.has(e) || Q("Cannot " + s), W = (e, t, s) => (T(e, t, "read from private field"), s ? s.call(e) : t.get(e)), k = (e, t, s) => t.has(e) ? Q("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, s), we = (e, t, s, a) => (T(e, t, "write to private field"), t.set(e, s), s), u = (e, t, s) => (T(e, t, "access private method"), s), b, C, n, f, y, _, O, V, X, Z, ee, te, se;
function R(e) {
  return e.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
let p = class extends A(P) {
  constructor() {
    super(...arguments), k(this, n), this.rows = [], this.showPage = !1, this.canIgnore = !1, this.showFixes = !1, this.fixes = /* @__PURE__ */ new Map(), this.pageSize = 25, this._page = 1, k(this, b, /* @__PURE__ */ new Map()), this._choices = /* @__PURE__ */ new Map(), k(this, C, (e) => {
      this._page = e.target.current;
    });
  }
  willUpdate(e) {
    if (e.has("rows")) {
      const t = /* @__PURE__ */ new Map();
      for (const s of this.rows.filter((a) => F(a.issue)))
        t.set(s.pageId, [...t.get(s.pageId) ?? [], s]);
      we(this, b, t);
    }
    (e.has("rows") || e.has("pageSize")) && (this._page = Math.min(this._page, S(this.rows.length, this.pageSize)));
  }
  render() {
    if (this.rows.length === 0)
      return o`<p class="empty">No issues to show.</p>`;
    const e = S(this.rows.length, this.pageSize), t = Math.min(this._page, e), s = (t - 1) * this.pageSize + 1, a = Math.min(t * this.pageSize, this.rows.length), i = be(this.rows, t, this.pageSize);
    return o`
      <uui-table aria-label="Spelling and grammar issues">
        <uui-table-head>
          ${this.showPage ? o`<uui-table-head-cell>Page</uui-table-head-cell>` : c}
          <uui-table-head-cell>Field</uui-table-head-cell>
          <uui-table-head-cell>Type</uui-table-head-cell>
          <uui-table-head-cell>Source</uui-table-head-cell>
          <uui-table-head-cell>Flagged</uui-table-head-cell>
          <uui-table-head-cell>Suggestion</uui-table-head-cell>
          <uui-table-head-cell>Message</uui-table-head-cell>
          ${this.canIgnore || this.showFixes ? u(this, n, se).call(this) : c}
        </uui-table-head>
        ${le(
      i,
      (l) => l.id,
      (l, r) => o`
            ${this.showPage && (r === 0 || i[r - 1].pageId !== l.pageId) ? u(this, n, ee).call(this, l) : c}
            ${u(this, n, te).call(this, l)}
          `
    )}
      </uui-table>
      ${e > 1 ? o`
            <div class="pagination">
              <span class="muted">Showing ${s}-${a} of ${this.rows.length} issues</span>
              <uui-pagination .total=${e} .current=${t} @change=${W(this, C)}></uui-pagination>
            </div>
          ` : c}
    `;
  }
};
b = /* @__PURE__ */ new WeakMap();
C = /* @__PURE__ */ new WeakMap();
n = /* @__PURE__ */ new WeakSet();
f = function(e, t) {
  this.dispatchEvent(new CustomEvent(e, { detail: t, bubbles: !0, composed: !0 }));
};
y = function(e) {
  const t = U(e.issue), s = this.fixes.get(e.id) ?? this._choices.get(e.id);
  return s && t.includes(s) ? s : t[0];
};
_ = function(e) {
  return e.filter((t) => F(t.issue) && !this.fixes.has(t.id)).map((t) => ({ row: t, suggestion: u(this, n, y).call(this, t) }));
};
O = function(e) {
  const t = u(this, n, _).call(this, e);
  t.length > 0 && u(this, n, f).call(this, "add-fixes", t);
};
V = function(e, t) {
  this._choices = new Map(this._choices).set(e.id, t), this.fixes.has(e.id) && u(this, n, f).call(this, "add-fix", { row: e, suggestion: t });
};
X = function(e) {
  const t = U(e.issue);
  if (this.showFixes && t.length > 1) {
    const s = u(this, n, y).call(this, e);
    return o`<uui-select
        label=${`Suggestion for ${e.issue.originalText}`}
        .options=${t.map((a) => ({ name: a, value: a, selected: a === s }))}
        @change=${(a) => u(this, n, V).call(this, e, a.target.value)}
      ></uui-select>`;
  }
  return t[0] ? o`<span class="suggested">${t[0]}</span>` : o`<span class="muted">-</span>`;
};
Z = function(e) {
  const { issue: t } = e, s = this.fixes.has(e.id);
  return o`
      <uui-table-cell class="actions">
        ${this.showFixes && F(t) ? s ? o`<uui-button
                compact
                look="primary"
                color="positive"
                label=${`Remove the fix for ${t.originalText}`}
                @click=${() => u(this, n, f).call(this, "remove-fix", e.id)}
              ><uui-icon name="icon-check"></uui-icon> Added</uui-button>` : o`<uui-button
                compact
                look="outline"
                color="positive"
                label=${`Add the fix for ${t.originalText}`}
                @click=${() => u(this, n, f).call(this, "add-fix", { row: e, suggestion: u(this, n, y).call(this, e) })}
              >Add fix</uui-button>` : c}
        ${this.canIgnore && ne(t) ? o`<uui-button
              compact
              look="outline"
              label=${`Ignore the word ${t.originalText} everywhere`}
              @click=${() => u(this, n, f).call(this, "ignore-word", t.originalText)}
            >Ignore word</uui-button>` : c}
      </uui-table-cell>
    `;
};
ee = function(e) {
  const t = W(this, b).get(e.pageId) ?? [];
  if (!this.showFixes || t.length < 2)
    return c;
  const s = u(this, n, _).call(this, t).length;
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
            ?disabled=${s === 0}
            @click=${() => u(this, n, O).call(this, t)}
          >${s === 0 ? "All added" : `Add all ${s}`}</uui-button>
        </uui-table-cell>
      </uui-table-row>
    `;
};
te = function(e) {
  const { issue: t } = e;
  return o`
      <uui-table-row>
        ${this.showPage ? o`<uui-table-cell><a href=${e.editPath}>${e.pageName}</a></uui-table-cell>` : c}
        <uui-table-cell class="field">${t.propertyAlias}</uui-table-cell>
        <uui-table-cell><span class="pill pill--${R(t.issueType)}">${t.issueType}</span></uui-table-cell>
        <uui-table-cell><span class="pill pill--source-${R(t.source)}">${t.source}</span></uui-table-cell>
        <uui-table-cell>${t.originalText ? o`<span class="flagged">${t.originalText}</span>` : c}</uui-table-cell>
        <uui-table-cell>${u(this, n, X).call(this, e)}</uui-table-cell>
        <uui-table-cell class="message">${t.message}</uui-table-cell>
        ${this.canIgnore || this.showFixes ? u(this, n, Z).call(this, e) : c}
      </uui-table-row>
    `;
};
se = function() {
  const e = this.showFixes ? u(this, n, _).call(this, this.rows).length : 0;
  return o`
      <uui-table-head-cell class="actions">
        ${this.showFixes && W(this, b).size > 0 ? o`<uui-button
              compact
              look="outline"
              color="positive"
              label="Add all the fixes in this report"
              ?disabled=${e === 0}
              @click=${() => u(this, n, O).call(this, this.rows)}
            >${e === 0 ? "All added" : `Add all ${e}`}</uui-button>` : c}
      </uui-table-head-cell>
    `;
};
p.styles = [
  E,
  M`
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

      /* A fixed width, so the buttons stay on one line however long the other columns' text is. */
      .actions {
        flex: 0 0 200px;
        flex-wrap: nowrap;
        gap: var(--uui-size-space-2, 6px);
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
  G()
], p.prototype, "_page", 2);
d([
  G()
], p.prototype, "_choices", 2);
p = d([
  I("wordsmith-issues-table")
], p);
export {
  be as a,
  Ce as b,
  K as f,
  S as p,
  Se as w
};
//# sourceMappingURL=issues-table.element-CbpTYaSH.js.map
