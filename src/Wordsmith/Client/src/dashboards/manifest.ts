export const manifests: Array<UmbExtensionManifest> = [
  {
    name: "Wordsmith Dashboard",
    alias: "Wordsmith.Dashboard",
    type: "dashboard",
    element: () => import("./dashboard.element.js"),
    weight: -10,
    meta: {
      label: "Content Quality",
      pathname: "wordsmith-dashboard",
    },
    conditions: [
      {
        alias: "Umb.Condition.SectionAlias",
        match: "Umb.Section.Content",
      },
    ],
  },
];
