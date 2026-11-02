import { LitElement as $, nothing as v, html as f, css as E, property as m, customElement as P } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as k } from "@umbraco-cms/backoffice/element-api";
import { d as y } from "./fix-locator-DEHrAK4-.js";
import { w as C } from "./wordsmith-styles-DOm0LlAo.js";
function p(e) {
  return e.match(/\s+|[^\s]+/g) ?? [];
}
function z(e, t) {
  const i = p(e), s = p(t);
  let n = 0;
  for (; n < i.length && n < s.length && i[n] === s[n]; )
    n++;
  let r = i.length, o = s.length;
  for (; r > n && o > n && i[r - 1] === s[o - 1]; )
    r--, o--;
  const l = [];
  c(l, "same", i.slice(0, n).join(""));
  for (const a of F(i.slice(n, r), s.slice(n, o)))
    c(l, a.type, a.text);
  return c(l, "same", i.slice(r).join("")), l;
}
const A = 1e6, B = 200, w = 6;
function F(e, t) {
  return (e.length + 1) * (t.length + 1) > A ? M(e, t) : L(e, t);
}
function M(e, t) {
  const i = [];
  let s = 0, n = 0;
  for (; s < e.length && n < t.length; ) {
    if (e[s] === t[n]) {
      c(i, "same", e[s++]), n++;
      continue;
    }
    const r = W(e, t, s, n);
    if (!r)
      break;
    c(i, "del", e.slice(s, r.i).join("")), c(i, "ins", t.slice(n, r.j).join("")), s = r.i, n = r.j;
  }
  return c(i, "del", e.slice(s).join("")), c(i, "ins", t.slice(n).join("")), i;
}
function W(e, t, i, s) {
  for (let n = 1; n <= B; n++)
    for (let r = 0; r <= n; r++) {
      const o = i + r, l = s + n - r;
      if (o >= e.length || l >= t.length)
        continue;
      let a = 0;
      for (; a < w && o + a < e.length && l + a < t.length && e[o + a] === t[l + a]; )
        a++;
      if (a === w || o + a === e.length && l + a === t.length && a > 0)
        return { i: o, j: l };
    }
}
function L(e, t) {
  const i = Array.from({ length: e.length + 1 }, () => new Array(t.length + 1).fill(0));
  for (let o = e.length - 1; o >= 0; o--)
    for (let l = t.length - 1; l >= 0; l--)
      i[o][l] = e[o] === t[l] ? i[o + 1][l + 1] + 1 : Math.max(i[o + 1][l], i[o][l + 1]);
  const s = [];
  let n = 0, r = 0;
  for (; n < e.length && r < t.length; )
    e[n] === t[r] ? (c(s, "same", e[n]), n++, r++) : i[n + 1][r] >= i[n][r + 1] ? c(s, "del", e[n++]) : c(s, "ins", t[r++]);
  for (; n < e.length; )
    c(s, "del", e[n++]);
  for (; r < t.length; )
    c(s, "ins", t[r++]);
  return s;
}
function c(e, t, i) {
  if (!i)
    return;
  const s = e[e.length - 1];
  s && s.type === t ? s.text += i : e.push({ type: t, text: i });
}
function O(e) {
  return e.filter((t) => t.type !== "ins");
}
function S(e) {
  return e.filter((t) => t.type !== "del");
}
function R(e, t = 6) {
  return e.every((i) => i.type === "same") ? [...e] : e.map((i, s) => {
    if (i.type !== "same")
      return i;
    const n = p(i.text), r = s === 0, o = s === e.length - 1, l = r ? 0 : t * 2, a = o ? 0 : t * 2;
    if (n.length <= l + a + 2)
      return i;
    const b = r ? "" : n.slice(0, l).join(""), j = o ? "" : n.slice(n.length - a).join("");
    return { type: "same", text: `${r ? "" : b}…${o ? "" : j}` };
  });
}
var D = Object.defineProperty, I = Object.getOwnPropertyDescriptor, _ = (e) => {
  throw TypeError(e);
}, u = (e, t, i, s) => {
  for (var n = s > 1 ? void 0 : s ? I(t, i) : t, r = e.length - 1, o; r >= 0; r--)
    (o = e[r]) && (n = (s ? o(t, i, n) : o(n)) || n);
  return s && n && D(t, i, n), n;
}, J = (e, t, i) => t.has(e) || _("Cannot " + i), T = (e, t, i) => t.has(e) ? _("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, i), x = (e, t, i) => (J(e, t, "access private method"), i), d, g;
let h = class extends k($) {
  constructor() {
    super(...arguments), T(this, d), this.removable = !1, this.disabled = !1;
  }
  render() {
    if (!this.change)
      return v;
    const e = R(z(this.change.before, this.change.after), 8);
    return f`
      <div class="header">
        <span class="field">${y(this.change.propertyPath)}</span>
        ${this.removable ? f`<uui-button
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
          <p class="diff">${O(e).map((t) => x(this, d, g).call(this, t))}</p>
        </div>
        <div>
          <span class="label">After</span>
          <p class="diff">${S(e).map((t) => x(this, d, g).call(this, t))}</p>
        </div>
      </div>
    `;
  }
};
d = /* @__PURE__ */ new WeakSet();
g = function(e) {
  return e.type === "del" ? f`<del>${e.text}</del>` : e.type === "ins" ? f`<ins>${e.text}</ins>` : e.text;
};
h.styles = [
  C,
  E`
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
], h.prototype, "change", 2);
u([
  m({ type: Boolean })
], h.prototype, "removable", 2);
u([
  m({ type: Boolean })
], h.prototype, "disabled", 2);
h = u([
  P("wordsmith-field-change")
], h);
//# sourceMappingURL=field-change.element-DbA-KsEA.js.map
