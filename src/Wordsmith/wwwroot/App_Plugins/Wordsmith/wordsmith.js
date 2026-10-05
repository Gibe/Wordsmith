import { UMB_WORKSPACE_CONDITION_ALIAS as t } from "@umbraco-cms/backoffice/workspace";
const a = [
  {
    name: "Wordsmith Entrypoint",
    alias: "Wordsmith.Entrypoint",
    type: "backofficeEntryPoint",
    js: () => import("./entrypoint-B_GEHnpc.js")
  }
], o = [
  {
    name: "Wordsmith Dashboard",
    alias: "Wordsmith.Dashboard",
    type: "dashboard",
    element: () => import("./dashboard.element-Ck0QRjfa.js"),
    weight: -10,
    meta: {
      label: "Content Quality",
      pathname: "wordsmith-dashboard"
    },
    conditions: [
      {
        alias: "Umb.Condition.SectionAlias",
        match: "Umb.Section.Content"
      }
    ]
  }
], e = [
  {
    type: "workspaceView",
    name: "Wordsmith Workspace View",
    alias: "Wordsmith.WorkspaceView.NodeScan",
    element: () => import("./grammar-checker-workspace-view.element-CX7Cs4LB.js"),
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
], n = [
  ...a,
  ...o,
  ...e
];
export {
  n as manifests
};
//# sourceMappingURL=wordsmith.js.map
