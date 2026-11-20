import { LitElement as c, html as m, customElement as d } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as u } from "@umbraco-cms/backoffice/element-api";
const o = "/section/wordsmith";
function h(e) {
  const t = e.indexOf(o);
  return t < 0 ? o : e.slice(0, t + o.length);
}
var p = Object.getOwnPropertyDescriptor, f = (e, t, i, s) => {
  for (var n = s > 1 ? void 0 : s ? p(t, i) : t, r = e.length - 1, a; r >= 0; r--)
    (a = e[r]) && (n = a(n) || n);
  return n;
};
let l = class extends u(c) {
  connectedCallback() {
    super.connectedCallback(), history.replaceState(null, "", `${h(location.pathname)}/workspace/wordsmith-scan/scan`);
  }
  render() {
    return m`<uui-loader></uui-loader>`;
  }
};
l = f([
  d("wordsmith-landing")
], l);
const v = l;
export {
  l as WordsmithLandingElement,
  v as default
};
//# sourceMappingURL=landing.element-xD99KZZL.js.map
