import { LitElement as $, nothing as v, html as p, css as P, property as m, customElement as E } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as k } from "@umbraco-cms/backoffice/element-api";
import { d as y } from "./fix-locator-CxxtxmDz.js";
import { w as z } from "./wordsmith-styles-DOm0LlAo.js";
function f(e) {
  return e.match(/\s+|[^\s]+/g) ?? [];
}
function C(e, t) {
  const r = f(e), i = f(t);
  let s = 0;
  for (; s < r.length && s < i.length && r[s] === i[s]; )
    s++;
  let n = r.length, a = i.length;
  for (; n > s && a > s && r[n - 1] === i[a - 1]; )
    n--, a--;
  const o = [];
  l(o, "same", r.slice(0, s).join(""));
  for (const h of j(r.slice(s, n), i.slice(s, a)))
    l(o, h.type, h.text);
  return l(o, "same", r.slice(n).join("")), o;
}
function j(e, t) {
  const r = Array.from({ length: e.length + 1 }, () => new Array(t.length + 1).fill(0));
  for (let a = e.length - 1; a >= 0; a--)
    for (let o = t.length - 1; o >= 0; o--)
      r[a][o] = e[a] === t[o] ? r[a + 1][o + 1] + 1 : Math.max(r[a + 1][o], r[a][o + 1]);
  const i = [];
  let s = 0, n = 0;
  for (; s < e.length && n < t.length; )
    e[s] === t[n] ? (l(i, "same", e[s]), s++, n++) : r[s + 1][n] >= r[s][n + 1] ? l(i, "del", e[s++]) : l(i, "ins", t[n++]);
  for (; s < e.length; )
    l(i, "del", e[s++]);
  for (; n < t.length; )
    l(i, "ins", t[n++]);
  return i;
}
function l(e, t, r) {
  if (!r)
    return;
  const i = e[e.length - 1];
  i && i.type === t ? i.text += r : e.push({ type: t, text: r });
}
function A(e) {
  return e.filter((t) => t.type !== "ins");
}
function F(e) {
  return e.filter((t) => t.type !== "del");
}
function B(e, t = 6) {
  return e.every((r) => r.type === "same") ? [...e] : e.map((r, i) => {
    if (r.type !== "same")
      return r;
    const s = f(r.text), n = i === 0, a = i === e.length - 1, o = n ? 0 : t * 2, h = a ? 0 : t * 2;
    if (s.length <= o + h + 2)
      return r;
    const b = n ? "" : s.slice(0, o).join(""), _ = a ? "" : s.slice(s.length - h).join("");
    return { type: "same", text: `${n ? "" : b}…${a ? "" : _}` };
  });
}
var L = Object.defineProperty, M = Object.getOwnPropertyDescriptor, x = (e) => {
  throw TypeError(e);
}, u = (e, t, r, i) => {
  for (var s = i > 1 ? void 0 : i ? M(t, r) : t, n = e.length - 1, a; n >= 0; n--)
    (a = e[n]) && (s = (i ? a(t, r, s) : a(s)) || s);
  return i && s && L(t, r, s), s;
}, O = (e, t, r) => t.has(e) || x("Cannot " + r), S = (e, t, r) => t.has(e) ? x("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, r), w = (e, t, r) => (O(e, t, "access private method"), r), d, g;
let c = class extends k($) {
  constructor() {
    super(...arguments), S(this, d), this.removable = !1, this.disabled = !1;
  }
  render() {
    if (!this.change)
      return v;
    const e = B(C(this.change.before, this.change.after), 8);
    return p`
      <div class="header">
        <span class="field">${y(this.change.propertyPath)}</span>
        ${this.removable ? p`<uui-button
              compact
              look="default"
              label=${`Leave out the change to ${y(this.change.propertyPath)}`}
              title="Leave this change out of this apply"
              ?disabled=${this.disabled}
              @click=${() => this.dispatchEvent(new CustomEvent("remove"))}
            ><uui-icon name="icon-wrong"></uui-icon></uui-button>` : v}
      </div>
      <div class="pair">
        <div>
          <span class="label">Before</span>
          <p class="diff">${A(e).map((t) => w(this, d, g).call(this, t))}</p>
        </div>
        <div>
          <span class="label">After</span>
          <p class="diff">${F(e).map((t) => w(this, d, g).call(this, t))}</p>
        </div>
      </div>
    `;
  }
};
d = /* @__PURE__ */ new WeakSet();
g = function(e) {
  return e.type === "del" ? p`<del>${e.text}</del>` : e.type === "ins" ? p`<ins>${e.text}</ins>` : e.text;
};
c.styles = [
  z,
  P`
      :host {
        display: block;
      }

      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--uui-size-space-3, 8px);
        margin-bottom: var(--uui-size-space-2, 6px);
      }

      .field {
        font-size: 12px;
        text-transform: uppercase;
        color: var(--uui-color-text-alt, #53606c);
      }

      .pair {
        display: grid;
        gap: var(--uui-size-space-3, 8px);
      }

      .label {
        display: block;
        font-size: 12px;
        font-weight: 700;
        color: var(--uui-color-text-alt, #53606c);
      }

      .diff {
        margin: 2px 0 0;
        padding: var(--uui-size-space-3, 8px) var(--uui-size-space-4, 12px);
        border-radius: var(--uui-border-radius, 3px);
        background: var(--uui-color-surface-alt, #f3f5f7);
        line-height: 1.6;
        overflow-wrap: anywhere;
      }

      del {
        background: var(--wordsmith-spelling-bg);
        color: var(--wordsmith-flagged);
        text-decoration: line-through;
        border-radius: 2px;
      }

      ins {
        background: var(--wordsmith-style-bg);
        color: var(--wordsmith-suggested);
        font-weight: 700;
        text-decoration: none;
        border-radius: 2px;
      }
    `
];
u([
  m({ attribute: !1 })
], c.prototype, "change", 2);
u([
  m({ type: Boolean })
], c.prototype, "removable", 2);
u([
  m({ type: Boolean })
], c.prototype, "disabled", 2);
c = u([
  E("wordsmith-field-change")
], c);
//# sourceMappingURL=field-change.element-Cbv6S3ty.js.map
