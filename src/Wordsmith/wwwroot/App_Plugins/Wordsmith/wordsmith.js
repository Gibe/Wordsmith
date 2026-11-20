import { UMB_WORKSPACE_CONDITION_ALIAS as a } from "@umbraco-cms/backoffice/workspace";
const e = [
  {
    name: "Wordsmith Entrypoint",
    alias: "Wordsmith.Entrypoint",
    type: "backofficeEntryPoint",
    js: () => import("./entrypoint-BXzQAyZ8.js")
  }
], i = [
  {
    type: "section",
    name: "Wordsmith Section",
    alias: "Wordsmith.Section",
    weight: 400,
    meta: {
      label: "Wordsmith",
      pathname: "wordsmith"
    }
  }
], t = [
  {
    alias: "Umb.Condition.SectionAlias",
    match: "Wordsmith.Section"
  }
], o = [
  {
    name: "Wordsmith Scan Dashboard",
    alias: "Wordsmith.Dashboard",
    type: "dashboard",
    element: () => import("./dashboard.element-Cr-nQh0h.js"),
    weight: 20,
    meta: {
      label: "Scan",
      pathname: "wordsmith-dashboard"
    },
    conditions: t
  },
  {
    name: "Wordsmith Settings Dashboard",
    alias: "Wordsmith.Dashboard.Settings",
    type: "dashboard",
    element: () => import("./settings-dashboard.element-B3bM-qqq.js"),
    weight: 10,
    meta: {
      label: "Settings",
      pathname: "wordsmith-settings"
    },
    conditions: t
  },
  {
    // The overlay opened from the Scan tab's "Apply" bar. Its alias must match the modal token.
    name: "Wordsmith Apply Fixes Modal",
    alias: "Wordsmith.Modal.ApplyFixes",
    type: "modal",
    element: () => import("./apply-fixes-modal.element-Ql5oJfho.js")
  },
  {
    // The lighter overlay on a node's Grammar tab. Its alias must match the modal token.
    name: "Wordsmith Preview Fixes Modal",
    alias: "Wordsmith.Modal.PreviewFixes",
    type: "modal",
    element: () => import("./preview-fixes-modal.element-CZwXThyl.js")
  }
], s = [
  {
    type: "workspaceView",
    name: "Wordsmith Workspace View",
    alias: "Wordsmith.WorkspaceView.NodeScan",
    element: () => import("./grammar-checker-workspace-view.element-C9nQNxwp.js"),
    weight: 50,
    meta: {
      label: "Grammar",
      pathname: "grammar-checker",
      icon: "icon-search"
    },
    conditions: [
      {
        alias: a,
        match: "Umb.Workspace.Document"
      }
    ]
  }
], n = [
  ...e,
  ...i,
  ...o,
  ...s
];
export {
  n as manifests
};
//# sourceMappingURL=wordsmith.js.map
