const WORDSMITH_SECTION_ALIAS = "Wordsmith.Section";
const WORDSMITH_MENU_ALIAS = "Wordsmith.Menu";

const SCAN_ENTITY_TYPE = "wordsmith-scan";
const SETTINGS_ENTITY_TYPE = "wordsmith-settings";
const SCAN_WORKSPACE_ALIAS = "Wordsmith.Workspace.Scan";
const SETTINGS_WORKSPACE_ALIAS = "Wordsmith.Workspace.Settings";

const wordsmithSection = [
  {
    alias: "Umb.Condition.SectionAlias",
    match: WORDSMITH_SECTION_ALIAS,
  },
];

const inWorkspace = (match: string) => [{ alias: "Umb.Condition.WorkspaceAlias", match }];

// The sidebar lists a menu item for each page of the section. Each opens a workspace (an entity type the menu
// item and the workspace share), which holds the page as its only view.
export const manifests: Array<UmbExtensionManifest> = [
  {
    name: "Wordsmith Sidebar Menu",
    alias: "Wordsmith.SectionSidebarApp.Menu",
    type: "sectionSidebarApp",
    kind: "menu",
    weight: 100,
    meta: {
      label: "Wordsmith",
      menu: WORDSMITH_MENU_ALIAS,
    },
    conditions: wordsmithSection,
  },
  {
    name: "Wordsmith Menu",
    alias: WORDSMITH_MENU_ALIAS,
    type: "menu",
  },
  {
    name: "Wordsmith Scan Menu Item",
    alias: "Wordsmith.MenuItem.Scan",
    type: "menuItem",
    weight: 200,
    meta: {
      label: "Scan",
      icon: "icon-search",
      entityType: SCAN_ENTITY_TYPE,
      menus: [WORDSMITH_MENU_ALIAS],
    },
  },
  {
    name: "Wordsmith Settings Menu Item",
    alias: "Wordsmith.MenuItem.Settings",
    type: "menuItem",
    weight: 100,
    meta: {
      label: "Settings",
      icon: "icon-settings",
      entityType: SETTINGS_ENTITY_TYPE,
      menus: [WORDSMITH_MENU_ALIAS],
    },
  },
  {
    name: "Wordsmith Scan Workspace",
    alias: SCAN_WORKSPACE_ALIAS,
    type: "workspace",
    kind: "default",
    meta: {
      entityType: SCAN_ENTITY_TYPE,
      headline: "Scan",
    },
  },
  {
    name: "Wordsmith Scan View",
    alias: "Wordsmith.WorkspaceView.Scan",
    type: "workspaceView",
    element: () => import("./dashboard.element.js"),
    weight: 100,
    meta: {
      label: "Scan",
      icon: "icon-search",
      pathname: "scan",
    },
    conditions: inWorkspace(SCAN_WORKSPACE_ALIAS),
  },
  {
    name: "Wordsmith Settings Workspace",
    alias: SETTINGS_WORKSPACE_ALIAS,
    type: "workspace",
    kind: "default",
    meta: {
      entityType: SETTINGS_ENTITY_TYPE,
      headline: "Settings",
    },
  },
  {
    name: "Wordsmith Settings View",
    alias: "Wordsmith.WorkspaceView.Settings",
    type: "workspaceView",
    element: () => import("./settings-dashboard.element.js"),
    weight: 100,
    meta: {
      label: "Settings",
      icon: "icon-settings",
      pathname: "settings",
    },
    conditions: inWorkspace(SETTINGS_WORKSPACE_ALIAS),
  },
  {
    // What the section shows before a menu item is chosen: it sends people straight to Scan.
    name: "Wordsmith Landing Dashboard",
    alias: "Wordsmith.Dashboard",
    type: "dashboard",
    element: () => import("./landing.element.js"),
    weight: 10,
    meta: {
      label: "Wordsmith",
      pathname: "wordsmith-dashboard",
    },
    conditions: wordsmithSection,
  },
  {
    // The overlay opened from the Scan page's "Apply" bar. Its alias must match the modal token.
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
