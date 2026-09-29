export const manifests: Array<UmbExtensionManifest> = [
  {
    name: "Wordsmith Entrypoint",
    alias: "Wordsmith.Entrypoint",
    type: "backofficeEntryPoint",
    js: () => import("./entrypoint.js"),
  },
];
