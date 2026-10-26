import { html as k, property as _, state as C, customElement as g } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement as y } from "@umbraco-cms/backoffice/lit-element";
import { e as E } from "./grammar-checker.shared-BdkHj-7_.js";
var T = Object.defineProperty, w = Object.getOwnPropertyDescriptor, v = (t) => {
  throw TypeError(t);
}, s = (t, e, a, o) => {
  for (var r = o > 1 ? void 0 : o ? w(e, a) : e, l = t.length - 1, h; l >= 0; l--)
    (h = t[l]) && (r = (o ? h(e, a, r) : h(r)) || r);
  return o && r && T(e, a, r), r;
}, b = (t, e, a) => e.has(t) || v("Cannot " + a), p = (t, e, a) => (b(t, e, "read from private field"), a ? a.call(t) : e.get(t)), u = (t, e, a) => e.has(t) ? v("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, a), f = (t, e, a) => (b(t, e, "access private method"), a), n, d, c, m;
let i = class extends y {
  constructor() {
    super(...arguments), u(this, c), this._status = "idle", u(this, n, () => {
      f(this, c, m).call(this);
    }), u(this, d, () => {
      this.api?.execute(this.editor);
    });
  }
  connectedCallback() {
    super.connectedCallback(), this.editor?.on("transaction", p(this, n)), f(this, c, m).call(this);
  }
  disconnectedCallback() {
    this.editor?.off("transaction", p(this, n)), super.disconnectedCallback();
  }
  render() {
    const t = this._status === "checking" ? "Checking grammar" : this.manifest?.meta.label ?? "Check grammar", e = this._status === "checking" ? "icon-loading" : this.manifest?.meta.icon ?? "icon-search";
    return k`
      <uui-button
        compact
        look="secondary"
        label=${t}
        title=${t}
        ?disabled=${this.api?.isDisabled(this.editor) ?? !0}
        @click=${p(this, d)}>
        <uui-icon name=${e}></uui-icon>
      </uui-button>
    `;
  }
};
n = /* @__PURE__ */ new WeakMap();
d = /* @__PURE__ */ new WeakMap();
c = /* @__PURE__ */ new WeakSet();
m = function() {
  if (!this.editor) {
    this._status = "idle";
    return;
  }
  this._status = E(this.editor).status;
};
s([
  _({ attribute: !1 })
], i.prototype, "api", 2);
s([
  _({ attribute: !1 })
], i.prototype, "editor", 2);
s([
  _({ attribute: !1 })
], i.prototype, "manifest", 2);
s([
  C()
], i.prototype, "_status", 2);
i = s([
  g("grammar-checker-tiptap-toolbar-button")
], i);
const P = i;
export {
  i as GrammarCheckerTiptapToolbarButtonElement,
  P as default
};
//# sourceMappingURL=grammar-checker.tiptap-toolbar-button.element-BBY8OTI6.js.map
