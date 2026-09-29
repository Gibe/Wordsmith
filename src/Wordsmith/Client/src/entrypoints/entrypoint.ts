import type {
  UmbEntryPointOnInit,
  UmbEntryPointOnUnload,
} from "@umbraco-cms/backoffice/extension-api";
import { UMB_AUTH_CONTEXT } from "@umbraco-cms/backoffice/auth";
import { setBackofficeAuthConfig } from "../services/backoffice-auth.js";
import { manifests as tiptapManifests } from "../tiptap/manifest.js";

const registeredAliases = tiptapManifests.map((manifest) => manifest.alias);

export const onInit: UmbEntryPointOnInit = (host, extensionRegistry) => {
  host.consumeContext(UMB_AUTH_CONTEXT, async (authContext) => {
    const config = authContext?.getOpenApiConfiguration();

    setBackofficeAuthConfig({
      token: config?.token ?? undefined,
      base: config?.base ?? undefined,
      credentials: config?.credentials ?? "same-origin",
    });
  });

  extensionRegistry.registerMany(tiptapManifests);
};

export const onUnload: UmbEntryPointOnUnload = (_host, extensionRegistry) => {
  setBackofficeAuthConfig(undefined);
  extensionRegistry.unregisterMany(registeredAliases);
};
