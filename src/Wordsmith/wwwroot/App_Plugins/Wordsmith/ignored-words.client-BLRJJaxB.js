import { b as n } from "./backoffice-auth-DOfW15Vs.js";
const r = "/umbraco/wordsmith/api/v1/ignored-words";
async function t(o, e) {
  if (!o.ok) {
    const d = await o.text();
    throw new Error(d || e);
  }
  return await o.json();
}
async function s() {
  const o = await n(r, { method: "GET" });
  return t(o, "The ignored words could not be loaded.");
}
async function i(o) {
  const e = await n(r, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ word: o })
  });
  return t(e, "The word could not be added to the ignore list.");
}
async function c(o) {
  const e = await n(`${r}?word=${encodeURIComponent(o)}`, {
    method: "DELETE"
  });
  return t(e, "The word could not be removed from the ignore list.");
}
export {
  i as a,
  s as g,
  c as r
};
//# sourceMappingURL=ignored-words.client-BLRJJaxB.js.map
