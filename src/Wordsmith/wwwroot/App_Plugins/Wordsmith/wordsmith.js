import { UMB_WORKSPACE_CONDITION_ALIAS as r } from "@umbraco-cms/backoffice/workspace";
const c = [
  {
    name: "Wordsmith Entrypoint",
    alias: "Wordsmith.Entrypoint",
    type: "backofficeEntryPoint",
    js: () => import("./entrypoint-BXzQAyZ8.js")
  }
], d = [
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
], h = "Wordsmith.Section", e = "Wordsmith.Menu", t = "wordsmith-scan", i = "wordsmith-settings", a = "Wordsmith.Workspace.Scan", s = "Wordsmith.Workspace.Settings", n = [
  {
    alias: "Umb.Condition.SectionAlias",
    match: h
  }
], o = (m) => [{ alias: "Umb.Condition.WorkspaceAlias", match: m }], p = [
  {
    name: "Wordsmith Sidebar Menu",
    alias: "Wordsmith.SectionSidebarApp.Menu",
    type: "sectionSidebarApp",
    kind: "menu",
    weight: 100,
    meta: {
      label: "Wordsmith",
      menu: e
    },
    conditions: n
  },
  {
    name: "Wordsmith Menu",
    alias: e,
    type: "menu"
  },
  {
    name: "Wordsmith Scan Menu Item",
    alias: "Wordsmith.MenuItem.Scan",
    type: "menuItem",
    weight: 200,
    meta: {
      label: "Scan",
      icon: "icon-search",
      entityType: t,
      menus: [e]
    }
  },
  {
    name: "Wordsmith Settings Menu Item",
    alias: "Wordsmith.MenuItem.Settings",
    type: "menuItem",
    weight: 100,
    meta: {
      label: "Settings",
      icon: "icon-settings",
      entityType: i,
      menus: [e]
    }
  },
  {
    name: "Wordsmith Scan Workspace",
    alias: a,
    type: "workspace",
    kind: "default",
    meta: {
      entityType: t,
      headline: "Scan"
    }
  },
  {
    name: "Wordsmith Scan View",
    alias: "Wordsmith.WorkspaceView.Scan",
    type: "workspaceView",
    element: () => import("./dashboard.element-Cjc0DkD0.js"),
    weight: 100,
    meta: {
      label: "Scan",
      icon: "icon-search",
      pathname: "scan"
    },
    conditions: o(a)
  },
  {
    name: "Wordsmith Settings Workspace",
    alias: s,
    type: "workspace",
    kind: "default",
    meta: {
      entityType: i,
      headline: "Settings"
    }
  },
  {
    name: "Wordsmith Settings View",
    alias: "Wordsmith.WorkspaceView.Settings",
    type: "workspaceView",
    element: () => import("./settings-dashboard.element-PWBtOLf8.js"),
    weight: 100,
    meta: {
      label: "Settings",
      icon: "icon-settings",
      pathname: "settings"
    },
    conditions: o(s)
  },
  {
    // What the section shows before a menu item is chosen: it sends people straight to Scan.
    name: "Wordsmith Landing Dashboard",
    alias: "Wordsmith.Dashboard",
    type: "dashboard",
    element: () => import("./landing.element-DrR_Lp0S.js"),
    weight: 10,
    meta: {
      label: "Wordsmith",
      pathname: "wordsmith-dashboard"
    },
    conditions: n
  },
  {
    // The overlay opened from the Scan page's "Apply" bar. Its alias must match the modal token.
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
], l = [
  {
    type: "workspaceView",
    name: "Wordsmith Workspace View",
    alias: "Wordsmith.WorkspaceView.NodeScan",
    element: () => import("./grammar-checker-workspace-view.element-4g4IsWSp.js"),
    weight: 50,
    meta: {
      label: "Grammar",
      pathname: "grammar-checker",
      icon: "icon-search"
    },
    conditions: [
      {
        alias: r,
        match: "Umb.Workspace.Document"
      }
    ]
  }
], S = [
  ...c,
  ...d,
  ...p,
  ...l
];
export {
  S as manifests
};
//# sourceMappingURL=wordsmith.js.map
