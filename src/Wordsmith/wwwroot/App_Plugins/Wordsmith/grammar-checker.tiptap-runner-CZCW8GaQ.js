import { b as s } from "./backoffice-auth-DOfW15Vs.js";
import { d as c, f as o, s as n, h as i, i as m } from "./grammar-checker.shared-BMGRWhjC.js";
const h = "/umbraco/wordsmith/api/v1/editor-check";
async function f(r) {
  const a = await s(h, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(r)
  });
  if (!a.ok) {
    const t = await a.text();
    throw new Error(t || "The editor grammar check request failed.");
  }
  return await a.json();
}
async function d(r, a = "richTextEditor") {
  if (!r)
    return;
  const t = c(r);
  if (!t.trim()) {
    o(r);
    return;
  }
  try {
    n(r);
    const e = await f({
      propertyAlias: a,
      html: r.getHTML(),
      text: t
    });
    i(r, e);
  } catch (e) {
    m(
      r,
      e instanceof Error ? e.message : "The editor grammar check failed."
    );
  }
}
export {
  d as r
};
//# sourceMappingURL=grammar-checker.tiptap-runner-CZCW8GaQ.js.map
