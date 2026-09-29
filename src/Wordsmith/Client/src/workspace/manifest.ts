import { UMB_WORKSPACE_CONDITION_ALIAS } from "@umbraco-cms/backoffice/workspace";

export const manifests: Array<UmbExtensionManifest> = [
  {
    type: "workspaceView",
    name: "Wordsmith Workspace View",
    alias: "Wordsmith.WorkspaceView.NodeScan",
    element: () => import("./grammar-checker-workspace-view.element.js"),
    weight: 50,
    meta: {
      label: "Grammar",
      pathname: "grammar-checker",
      icon: "icon-search",
    },
    conditions: [
      {
        alias: UMB_WORKSPACE_CONDITION_ALIAS,
        match: "Umb.Workspace.Document",
      },
    ],
  },
];
