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
];
