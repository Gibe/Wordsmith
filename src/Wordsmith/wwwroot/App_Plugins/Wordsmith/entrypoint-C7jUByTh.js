import { UMB_AUTH_CONTEXT as n } from "@umbraco-cms/backoffice/auth";
import { s as e } from "./backoffice-auth-DOfW15Vs.js";
const o = [
  {
    type: "tiptapExtension",
    alias: "Wordsmith.Tiptap.Grammar",
    name: "Wordsmith Tiptap Extension",
    api: () => import("./grammar-checker.tiptap-api-jdmYT-Bx.js"),
    meta: {
      icon: "icon-search",
      label: "Grammar Checker",
      group: "#tiptap_extGroup_interactive"
    }
  },
  {
    type: "tiptapToolbarExtension",
    kind: "button",
    alias: "Wordsmith.Tiptap.Toolbar.Check",
    name: "Wordsmith Tiptap Toolbar Extension",
    api: () => import("./grammar-checker.tiptap-toolbar-api-DFWd0_Ao.js"),
    element: () => import("./grammar-checker.tiptap-toolbar-button.element-CgHbfPQp.js"),
    forExtensions: ["Wordsmith.Tiptap.Grammar"],
    meta: {
      alias: "grammarCheck",
      icon: "icon-search",
      label: "Check grammar"
    }
  },
  {
    type: "tiptapStatusbarExtension",
    alias: "Wordsmith.Tiptap.Statusbar",
    name: "Wordsmith Tiptap Statusbar Extension",
    element: () => import("./grammar-checker.tiptap-statusbar.element-BE9uuIls.js"),
    forExtensions: ["Wordsmith.Tiptap.Grammar"],
    meta: {
      alias: "grammarStatus",
      icon: "icon-search",
      label: "Grammar Checker"
    }
  }
], s = o.map((t) => t.alias), c = (t, a) => {
  t.consumeContext(n, async (r) => {
    const i = r?.getOpenApiConfiguration();
    e({
      token: i?.token ?? void 0,
      base: i?.base ?? void 0,
      credentials: i?.credentials ?? "same-origin"
    });
  }), a.registerMany(o);
}, l = (t, a) => {
  e(void 0), a.unregisterMany(s);
};
export {
  c as onInit,
  l as onUnload
};
//# sourceMappingURL=entrypoint-C7jUByTh.js.map
