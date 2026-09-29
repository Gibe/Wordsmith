import { b as a } from "./backoffice-auth-DOfW15Vs.js";
const m = "/umbraco/wordsmith/api/v1/scan", o = "/umbraco/wordsmith/api/v1/reports", p = "/umbraco/wordsmith/api/v1/scan-node", w = "/umbraco/wordsmith/api/v1/grammar-status", r = "/umbraco/wordsmith/api/v1/grammar-settings";
async function h() {
  const t = await a(m, {
    method: "GET"
  });
  if (!t.ok) {
    const e = await t.text();
    throw new Error(e || "The grammar scan request failed.");
  }
  return await t.json();
}
async function u(t) {
  const e = await a(`${p}/${t}`, {
    method: "GET"
  });
  if (!e.ok) {
    const s = await e.text();
    throw new Error(s || "The page grammar scan request failed.");
  }
  return await e.json();
}
async function f() {
  const t = await a(o, {
    method: "GET"
  });
  if (!t.ok) {
    const e = await t.text();
    throw new Error(e || "The report history request failed.");
  }
  return await t.json();
}
async function g(t) {
  const e = await a(`${o}/${t}`, {
    method: "GET"
  });
  if (!e.ok) {
    const s = await e.text();
    throw new Error(s || "The report request failed.");
  }
  return await e.json();
}
async function l(t) {
  const e = await a(`${o}/${t}/export`, {
    method: "GET",
    headers: {
      Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    }
  });
  if (!e.ok) {
    const c = await e.text();
    throw new Error(c || "The report export failed.");
  }
  const s = e.headers.get("Content-Disposition") ?? "", n = /filename\*?=(?:UTF-8''|\")?([^;\"]+)/i.exec(s), i = decodeURIComponent(n?.[1] ?? `grammar-report-${t}.xlsx`).replace(/\"/g, "");
  return {
    blob: await e.blob(),
    fileName: i
  };
}
async function E() {
  const t = await a(w, {
    method: "GET"
  });
  if (!t.ok) {
    const e = await t.text();
    throw new Error(e || "The grammar status request failed.");
  }
  return await t.json();
}
async function T() {
  const t = await a(r, {
    method: "GET"
  });
  if (t.status === 403)
    return null;
  if (!t.ok) {
    const e = await t.text();
    throw new Error(e || "The grammar settings request failed.");
  }
  return await t.json();
}
async function x(t) {
  const e = await a(r, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(t)
  });
  if (!e.ok) {
    const s = await e.text();
    throw new Error(s || "Saving the grammar settings failed.");
  }
  return await e.json();
}
export {
  E as a,
  T as b,
  u as c,
  l as e,
  g,
  f as l,
  h as s,
  x as u
};
//# sourceMappingURL=grammar-checker.client-BqOEqTdC.js.map
