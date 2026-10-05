import { b as a } from "./backoffice-auth-DOfW15Vs.js";
const c = "/umbraco/wordsmith/api/v1/scan", s = "/umbraco/wordsmith/api/v1/reports", m = "/umbraco/wordsmith/api/v1/scan-node", p = "/umbraco/wordsmith/api/v1/grammar-status";
async function d() {
  const t = await a(c, {
    method: "GET"
  });
  if (!t.ok) {
    const e = await t.text();
    throw new Error(e || "The grammar scan request failed.");
  }
  return await t.json();
}
async function h(t) {
  const e = await a(`${m}/${t}`, {
    method: "GET"
  });
  if (!e.ok) {
    const o = await e.text();
    throw new Error(o || "The page grammar scan request failed.");
  }
  return await e.json();
}
async function f() {
  const t = await a(s, {
    method: "GET"
  });
  if (!t.ok) {
    const e = await t.text();
    throw new Error(e || "The report history request failed.");
  }
  return await t.json();
}
async function u(t) {
  const e = await a(`${s}/${t}`, {
    method: "GET"
  });
  if (!e.ok) {
    const o = await e.text();
    throw new Error(o || "The report request failed.");
  }
  return await e.json();
}
async function g(t) {
  const e = await a(`${s}/${t}/export`, {
    method: "GET",
    headers: {
      Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    }
  });
  if (!e.ok) {
    const i = await e.text();
    throw new Error(i || "The report export failed.");
  }
  const o = e.headers.get("Content-Disposition") ?? "", r = /filename\*?=(?:UTF-8''|\")?([^;\"]+)/i.exec(o), n = decodeURIComponent(r?.[1] ?? `grammar-report-${t}.xlsx`).replace(/\"/g, "");
  return {
    blob: await e.blob(),
    fileName: n
  };
}
async function l() {
  const t = await a(p, {
    method: "GET"
  });
  if (!t.ok) {
    const e = await t.text();
    throw new Error(e || "The grammar status request failed.");
  }
  return await t.json();
}
export {
  l as a,
  h as b,
  g as e,
  u as g,
  f as l,
  d as s
};
//# sourceMappingURL=grammar-checker.client-Ds08366q.js.map
