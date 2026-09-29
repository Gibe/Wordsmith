let e = {
  credentials: "same-origin"
};
function c(t) {
  e = {
    token: t?.token,
    base: t?.base,
    credentials: t?.credentials ?? "same-origin"
  };
}
async function r(t, a = {}) {
  const n = new Headers(a.headers ?? {}), s = typeof e.token == "function" ? await e.token() : e.token;
  n.has("Accept") || n.set("Accept", "application/json"), s && !n.has("Authorization") && n.set("Authorization", `Bearer ${s}`);
  const o = e.base ? new URL(t, e.base).toString() : t;
  return fetch(o, {
    ...a,
    credentials: a.credentials ?? e.credentials,
    headers: n
  });
}
export {
  r as b,
  c as s
};
//# sourceMappingURL=backoffice-auth-DOfW15Vs.js.map
