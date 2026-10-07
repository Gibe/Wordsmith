import { b as s } from "./backoffice-auth-DOfW15Vs.js";
import { i as c, j as o, s as n, k as i, l as m } from "./grammar-checker.shared-BHeYnxQ5.js";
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
async function k(r, a = "richTextEditor") {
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
  k as r
};
//# sourceMappingURL=grammar-checker.tiptap-runner-C5NotHtZ.js.map
