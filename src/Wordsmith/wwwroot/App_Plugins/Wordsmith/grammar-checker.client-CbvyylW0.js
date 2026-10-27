import { b as a } from "./backoffice-auth-DOfW15Vs.js";
const n = "/umbraco/wordsmith/api/v1/scan", s = "/umbraco/wordsmith/api/v1/reports", m = "/umbraco/wordsmith/api/v1/scan-progress", p = "/umbraco/wordsmith/api/v1/scan-node", w = "/umbraco/wordsmith/api/v1/grammar-status";
async function h(e) {
  const t = await a(e ? `${n}?scanId=${encodeURIComponent(e)}` : n, {
    method: "GET"
  });
  if (!t.ok) {
    const o = await t.text();
    throw new Error(o || "The grammar scan request failed.");
  }
  return await t.json();
}
async function f(e) {
  const t = await a(`${m}/${encodeURIComponent(e)}`, {
    method: "GET"
  });
  if (!t.ok)
    throw new Error("The scan progress request failed.");
  return await t.json();
}
async function u(e) {
  const t = await a(`${p}/${e}`, {
    method: "GET"
  });
  if (!t.ok) {
    const o = await t.text();
    throw new Error(o || "The page grammar scan request failed.");
  }
  return await t.json();
}
async function g() {
  const e = await a(s, {
    method: "GET"
  });
  if (!e.ok) {
    const t = await e.text();
    throw new Error(t || "The report history request failed.");
  }
  return await e.json();
}
async function l(e) {
  const t = await a(`${s}/${e}`, {
    method: "GET"
  });
  if (!t.ok) {
    const o = await t.text();
    throw new Error(o || "The report request failed.");
  }
  return await t.json();
}
async function E(e) {
  const t = await a(`${s}/${e}/export`, {
    method: "GET",
    headers: {
      Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    }
  });
  if (!t.ok) {
    const c = await t.text();
    throw new Error(c || "The report export failed.");
  }
  const o = t.headers.get("Content-Disposition") ?? "", r = /filename\*?=(?:UTF-8''|\")?([^;\"]+)/i.exec(o), i = decodeURIComponent(r?.[1] ?? `grammar-report-${e}.xlsx`).replace(/\"/g, "");
  return {
    blob: await t.blob(),
    fileName: i
  };
}
async function T() {
  const e = await a(w, {
    method: "GET"
  });
  if (!e.ok) {
    const t = await e.text();
    throw new Error(t || "The grammar status request failed.");
  }
  return await e.json();
}
export {
  l as a,
  T as b,
  u as c,
  E as e,
  f as g,
  g as l,
  h as s
};
//# sourceMappingURL=grammar-checker.client-CbvyylW0.js.map
