import { UMB_WORKSPACE_CONDITION_ALIAS as a } from "@umbraco-cms/backoffice/workspace";
const i = [
  {
    name: "Wordsmith Entrypoint",
    alias: "Wordsmith.Entrypoint",
    type: "backofficeEntryPoint",
    js: () => import("./entrypoint-BXzQAyZ8.js")
  }
], e = [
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
    element: () => import("./dashboard.element-C4D7Eykg.js"),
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
    element: () => import("./settings-dashboard.element-COKkSuHT.js"),
    weight: 10,
    meta: {
      label: "Settings",
      pathname: "wordsmith-settings"
    },
    conditions: t
  }
], s = [
  {
    type: "workspaceView",
    name: "Wordsmith Workspace View",
    alias: "Wordsmith.WorkspaceView.NodeScan",
    element: () => import("./grammar-checker-workspace-view.element-Da0BRsxN.js"),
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
], m = [
  ...i,
  ...e,
  ...o,
  ...s
];
export {
  m as manifests
};
//# sourceMappingURL=wordsmith.js.map
