import { LitElement as x, nothing as _, html as f, css as b, property as P, customElement as E } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as z } from "@umbraco-cms/backoffice/element-api";
import { d as C } from "./fix-locator-Bpm8Us4-.js";
import { w as $ } from "./wordsmith-styles-DOm0LlAo.js";
function p(e) {
  return e.match(/\s+|[^\s]+/g) ?? [];
}
function j(e, t) {
  const r = p(e), n = p(t);
  let s = 0;
  for (; s < r.length && s < n.length && r[s] === n[s]; )
    s++;
  let i = r.length, o = n.length;
  for (; i > s && o > s && r[i - 1] === n[o - 1]; )
    i--, o--;
  const l = [];
  a(l, "same", r.slice(0, s).join(""));
  for (const c of k(r.slice(s, i), n.slice(s, o)))
    a(l, c.type, c.text);
  return a(l, "same", r.slice(i).join("")), l;
}
function k(e, t) {
  const r = Array.from({ length: e.length + 1 }, () => new Array(t.length + 1).fill(0));
  for (let o = e.length - 1; o >= 0; o--)
    for (let l = t.length - 1; l >= 0; l--)
      r[o][l] = e[o] === t[l] ? r[o + 1][l + 1] + 1 : Math.max(r[o + 1][l], r[o][l + 1]);
  const n = [];
  let s = 0, i = 0;
  for (; s < e.length && i < t.length; )
    e[s] === t[i] ? (a(n, "same", e[s]), s++, i++) : r[s + 1][i] >= r[s][i + 1] ? a(n, "del", e[s++]) : a(n, "ins", t[i++]);
  for (; s < e.length; )
    a(n, "del", e[s++]);
  for (; i < t.length; )
    a(n, "ins", t[i++]);
  return n;
}
function a(e, t, r) {
  if (!r)
    return;
  const n = e[e.length - 1];
  n && n.type === t ? n.text += r : e.push({ type: t, text: r });
}
function A(e) {
  return e.filter((t) => t.type !== "ins");
}
function F(e) {
  return e.filter((t) => t.type !== "del");
}
function M(e, t = 6) {
  return e.every((r) => r.type === "same") ? [...e] : e.map((r, n) => {
    if (r.type !== "same")
      return r;
    const s = p(r.text), i = n === 0, o = n === e.length - 1, l = i ? 0 : t * 2, c = o ? 0 : t * 2;
    if (s.length <= l + c + 2)
      return r;
    const y = i ? "" : s.slice(0, l).join(""), w = o ? "" : s.slice(s.length - c).join("");
    return { type: "same", text: `${i ? "" : y}…${o ? "" : w}` };
  });
}
var O = Object.defineProperty, S = Object.getOwnPropertyDescriptor, m = (e) => {
  throw TypeError(e);
}, v = (e, t, r, n) => {
  for (var s = n > 1 ? void 0 : n ? S(t, r) : t, i = e.length - 1, o; i >= 0; i--)
    (o = e[i]) && (s = (n ? o(t, r, s) : o(s)) || s);
  return n && s && O(t, r, s), s;
}, W = (e, t, r) => t.has(e) || m("Cannot " + r), B = (e, t, r) => t.has(e) ? m("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, r), g = (e, t, r) => (W(e, t, "access private method"), r), h, u;
let d = class extends z(x) {
  constructor() {
    super(...arguments), B(this, h);
  }
  render() {
    if (!this.change)
      return _;
    const e = M(j(this.change.before, this.change.after), 8);
    return f`
      <div class="field">${C(this.change.propertyPath)}</div>
      <div class="pair">
        <div>
          <span class="label">Before</span>
          <p class="diff">${A(e).map((t) => g(this, h, u).call(this, t))}</p>
        </div>
        <div>
          <span class="label">After</span>
          <p class="diff">${F(e).map((t) => g(this, h, u).call(this, t))}</p>
        </div>
      </div>
    `;
  }
};
h = /* @__PURE__ */ new WeakSet();
u = function(e) {
  return e.type === "del" ? f`<del>${e.text}</del>` : e.type === "ins" ? f`<ins>${e.text}</ins>` : e.text;
};
d.styles = [
  $,
  b`
      :host {
        display: block;
      }

      .field {
        font-size: 12px;
        text-transform: uppercase;
        color: var(--uui-color-text-alt, #53606c);
        margin-bottom: var(--uui-size-space-2, 6px);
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
v([
  P({ attribute: !1 })
], d.prototype, "change", 2);
d = v([
  E("wordsmith-field-change")
], d);
//# sourceMappingURL=field-change.element-CPL2r07G.js.map
