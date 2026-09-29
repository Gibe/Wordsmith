export const manifests: Array<UmbExtensionManifest> = [
  {
    type: "tiptapExtension",
    alias: "Wordsmith.Tiptap.Grammar",
    name: "Wordsmith Tiptap Extension",
    api: () => import("./grammar-checker.tiptap-api.js"),
    meta: {
      icon: "icon-search",
      label: "Grammar Checker",
      group: "#tiptap_extGroup_interactive",
    },
  },
  {
    type: "tiptapToolbarExtension",
    kind: "button",
    alias: "Wordsmith.Tiptap.Toolbar.Check",
    name: "Wordsmith Tiptap Toolbar Extension",
    api: () => import("./grammar-checker.tiptap-toolbar-api.js"),
    element: () => import("./grammar-checker.tiptap-toolbar-button.element.js"),
    forExtensions: ["Wordsmith.Tiptap.Grammar"],
    meta: {
      alias: "grammarCheck",
      icon: "icon-search",
      label: "Check grammar",
    },
  },
  {
    type: "tiptapStatusbarExtension",
    alias: "Wordsmith.Tiptap.Statusbar",
    name: "Wordsmith Tiptap Statusbar Extension",
    element: () => import("./grammar-checker.tiptap-statusbar.element.js"),
    forExtensions: ["Wordsmith.Tiptap.Grammar"],
    meta: {
      alias: "grammarStatus",
      icon: "icon-search",
      label: "Grammar Checker",
    },
  },
];
