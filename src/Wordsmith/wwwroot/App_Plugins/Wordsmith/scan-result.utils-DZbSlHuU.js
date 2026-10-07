import { b as s } from "./backoffice-auth-DOfW15Vs.js";
const a = "/umbraco/wordsmith/api/v1/ignored-words";
async function i(o, e) {
  if (!o.ok) {
    const r = await o.text();
    throw new Error(r || e);
  }
  return await o.json();
}
async function m() {
  const o = await s(a, { method: "GET" });
  return i(o, "The ignored words could not be loaded.");
}
async function w(o) {
  const e = await s(a, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ word: o })
  });
  return i(e, "The word could not be added to the ignore list.");
}
async function f(o) {
  const e = await s(`${a}?word=${encodeURIComponent(o)}`, {
    method: "DELETE"
  });
  return i(e, "The word could not be removed from the ignore list.");
}
function l(o) {
  return o.source === "Hunspell" && o.issueType === "spelling" && !!o.originalText;
}
function p(o, e) {
  const r = e.trim().toLowerCase(), c = (t) => l(t) && t.originalText.trim().toLowerCase() === r;
  let d = 0;
  const u = o.pages.flatMap((t) => {
    const n = t.issues.filter((g) => !c(g));
    return d += t.issues.length - n.length, n.length === 0 ? [] : [{ ...t, issues: n, issueCount: n.length }];
  });
  return { ...o, pages: u, totalIssues: Math.max(0, o.totalIssues - d) };
}
export {
  w as a,
  m as g,
  l as i,
  f as r,
  p as w
};
//# sourceMappingURL=scan-result.utils-DZbSlHuU.js.map
