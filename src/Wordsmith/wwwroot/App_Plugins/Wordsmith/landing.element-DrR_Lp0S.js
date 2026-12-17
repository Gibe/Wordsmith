import { LitElement as m, html as i, customElement as c } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin as d } from "@umbraco-cms/backoffice/element-api";
import { w as u } from "./section-path-D_QScgVu.js";
var p = Object.getOwnPropertyDescriptor, h = (n, a, s, o) => {
  for (var e = o > 1 ? void 0 : o ? p(a, s) : a, t = n.length - 1, l; t >= 0; t--)
    (l = n[t]) && (e = l(e) || e);
  return e;
};
let r = class extends d(m) {
  connectedCallback() {
    super.connectedCallback(), history.replaceState(null, "", `${u(location.pathname)}/workspace/wordsmith-scan/scan`);
  }
  render() {
    return i`<uui-loader></uui-loader>`;
  }
};
r = h([
  c("wordsmith-landing")
], r);
const v = r;
export {
  r as WordsmithLandingElement,
  v as default
};
//# sourceMappingURL=landing.element-DrR_Lp0S.js.map
