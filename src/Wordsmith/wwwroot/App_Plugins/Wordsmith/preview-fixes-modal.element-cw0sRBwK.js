import { nothing as p, html as o, css as h, customElement as m } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement as g } from "@umbraco-cms/backoffice/modal";
import "./field-change.element-oPtq3Ms2.js";
import { w as v } from "./wordsmith-styles-DOm0LlAo.js";
var f = Object.getOwnPropertyDescriptor, u = (e) => {
  throw TypeError(e);
}, x = (e, t, a, s) => {
  for (var i = s > 1 ? void 0 : s ? f(t, a) : t, n = e.length - 1, d; n >= 0; n--)
    (d = e[n]) && (i = d(i) || i);
  return i;
}, y = (e, t, a) => t.has(e) || u("Cannot " + a), b = (e, t, a) => t.has(e) ? u("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, a), _ = (e, t, a) => (y(e, t, "access private method"), a), l, c;
let r = class extends g {
  constructor() {
    super(...arguments), b(this, l);
  }
  render() {
    const e = this.data?.changes ?? [], t = this.data?.failed ?? [], a = e.reduce((s, i) => s + i.fixIds.length, 0);
    return o`
      <umb-body-layout headline="Apply fixes to this page">
        <div id="main">
          <p class="summary">
            ${a === 0 ? "None of these fixes can be applied automatically." : o`<strong>${a}</strong> fix${a === 1 ? "" : "es"} will change this page's text. Nothing is saved
                  yet: use <strong>Save</strong> or <strong>Save and publish</strong> on the page to keep them.`}
          </p>

          ${e.map((s) => o`<uui-box><wordsmith-field-change .change=${s}></wordsmith-field-change></uui-box>`)}

          ${t.length > 0 ? o`
                <div class="cannot">
                  <strong>${t.length === 1 ? "1 fix can't" : `${t.length} fixes can't`} be applied here</strong>
                  <ul>${t.map((s) => o`<li>${s.message}</li>`)}</ul>
                </div>
              ` : p}
        </div>

        <uui-button slot="actions" label="Cancel" @click=${() => this._rejectModal()}>Cancel</uui-button>
        <uui-button
          slot="actions"
          look="primary"
          color="positive"
          label="Apply to page"
          ?disabled=${e.length === 0}
          @click=${() => _(this, l, c).call(this)}
        >Apply to page</uui-button>
      </umb-body-layout>
    `;
  }
};
l = /* @__PURE__ */ new WeakSet();
c = function() {
  this.value = { confirmed: !0 }, this._submitModal();
};
r.styles = [
  v,
  h`
      #main {
        display: grid;
        gap: var(--uui-size-layout-1);
      }

      .summary {
        margin: 0;
      }

      .cannot {
        padding: var(--uui-size-space-4, 12px);
        border-radius: var(--uui-border-radius, 3px);
        background: #fff4d6;
      }

      .cannot ul {
        margin: var(--uui-size-space-2, 6px) 0 0;
        padding-left: 20px;
      }
    `
];
r = x([
  m("wordsmith-preview-fixes-modal")
], r);
const E = r;
export {
  r as WordsmithPreviewFixesModalElement,
  E as default
};
//# sourceMappingURL=preview-fixes-modal.element-cw0sRBwK.js.map
