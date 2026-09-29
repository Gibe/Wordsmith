export interface BackofficeAuthConfig {
  token?: string | (() => Promise<string | undefined>);
  base?: string;
  credentials?: RequestCredentials;
}

let currentAuthConfig: BackofficeAuthConfig = {
  credentials: "same-origin",
};

export function setBackofficeAuthConfig(config?: BackofficeAuthConfig) {
  currentAuthConfig = {
    token: config?.token,
    base: config?.base,
    credentials: config?.credentials ?? "same-origin",
  };
}

export async function backofficeFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers ?? {});
  const token = typeof currentAuthConfig.token === "function"
    ? await currentAuthConfig.token()
    : currentAuthConfig.token;

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const url = currentAuthConfig.base ? new URL(path, currentAuthConfig.base).toString() : path;

  return fetch(url, {
    ...init,
    credentials: init.credentials ?? currentAuthConfig.credentials,
    headers,
  });
}
