import { UMB_WORKSPACE_CONDITION_ALIAS as t } from "@umbraco-cms/backoffice/workspace";
const a = [
  {
    name: "Wordsmith Entrypoint",
    alias: "Wordsmith.Entrypoint",
    type: "backofficeEntryPoint",
    js: () => import("./entrypoint-Bmpjs6tk.js")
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
], e = [
  {
    name: "Wordsmith Dashboard",
    alias: "Wordsmith.Dashboard",
    type: "dashboard",
    element: () => import("./dashboard.element-BAYxfiJR.js"),
    weight: -10,
    meta: {
      label: "Content Quality",
      pathname: "wordsmith-dashboard"
    },
    conditions: [
      {
        alias: "Umb.Condition.SectionAlias",
        match: "Wordsmith.Section"
      }
    ]
  }
], o = [
  {
    type: "workspaceView",
    name: "Wordsmith Workspace View",
    alias: "Wordsmith.WorkspaceView.NodeScan",
    element: () => import("./grammar-checker-workspace-view.element-DAWgQEIq.js"),
    weight: 50,
    meta: {
      label: "Grammar",
      pathname: "grammar-checker",
      icon: "icon-search"
    },
    conditions: [
      {
        alias: t,
        match: "Umb.Workspace.Document"
      }
    ]
  }
], m = [
  ...a,
  ...i,
  ...e,
  ...o
];
export {
  m as manifests
};
//# sourceMappingURL=wordsmith.js.map
