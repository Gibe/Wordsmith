const wordsmithSection = [
  {
    alias: "Umb.Condition.SectionAlias",
    match: "Wordsmith.Section",
  },
];

// A section shows one tab for each dashboard registered against it, highest weight first.
export const manifests: Array<UmbExtensionManifest> = [
  {
    name: "Wordsmith Scan Dashboard",
    alias: "Wordsmith.Dashboard",
    type: "dashboard",
    element: () => import("./dashboard.element.js"),
    weight: 20,
    meta: {
      label: "Scan",
      pathname: "wordsmith-dashboard",
    },
    conditions: wordsmithSection,
  },
  {
    name: "Wordsmith Settings Dashboard",
    alias: "Wordsmith.Dashboard.Settings",
    type: "dashboard",
    element: () => import("./settings-dashboard.element.js"),
    weight: 10,
    meta: {
      label: "Settings",
      pathname: "wordsmith-settings",
    },
    conditions: wordsmithSection,
  },
  {
    // The overlay opened from the Scan tab's "Apply" bar. Its alias must match the modal token.
    name: "Wordsmith Apply Fixes Modal",
    alias: "Wordsmith.Modal.ApplyFixes",
    type: "modal",
    element: () => import("./apply-fixes-modal.element.js"),
  },
  {
    // The lighter overlay on a node's Grammar tab. Its alias must match the modal token.
    name: "Wordsmith Preview Fixes Modal",
    alias: "Wordsmith.Modal.PreviewFixes",
    type: "modal",
    element: () => import("../workspace/preview-fixes-modal.element.js"),
  },
];
