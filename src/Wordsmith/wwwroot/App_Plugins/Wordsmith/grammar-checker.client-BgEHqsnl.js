import { b as o } from "./backoffice-auth-DOfW15Vs.js";
const i = "/umbraco/wordsmith/api/v1/scan", n = "/umbraco/wordsmith/api/v1/reports", m = "/umbraco/wordsmith/api/v1/scan-progress", p = "/umbraco/wordsmith/api/v1/scan-node", w = "/umbraco/wordsmith/api/v1/grammar-status";
async function d(t, e = !1) {
  const a = new URLSearchParams();
  t && a.set("scanId", t), e && a.set("changesOnly", "true");
  const s = await o(a.size > 0 ? `${i}?${a}` : i, {
    method: "GET"
  });
  if (!s.ok) {
    const r = await s.text();
    throw new Error(r || "The grammar scan request failed.");
  }
  return await s.json();
}
async function f(t) {
  const e = await o(`${m}/${encodeURIComponent(t)}`, {
    method: "GET"
  });
  if (!e.ok)
    throw new Error("The scan progress request failed.");
  return await e.json();
}
async function u(t) {
  const e = await o(`${p}/${t}`, {
    method: "GET"
  });
  if (!e.ok) {
    const a = await e.text();
    throw new Error(a || "The page grammar scan request failed.");
  }
  return await e.json();
}
async function g() {
  const t = await o(n, {
    method: "GET"
  });
  if (!t.ok) {
    const e = await t.text();
    throw new Error(e || "The report history request failed.");
  }
  return await t.json();
}
async function l(t) {
  const e = await o(`${n}/${t}`, {
    method: "GET"
  });
  if (!e.ok) {
    const a = await e.text();
    throw new Error(a || "The report request failed.");
  }
  return await e.json();
}
async function E(t) {
  const e = await o(`${n}/${t}/export`, {
    method: "GET",
    headers: {
      Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    }
  });
  if (!e.ok) {
    const c = await e.text();
    throw new Error(c || "The report export failed.");
  }
  const a = e.headers.get("Content-Disposition") ?? "", s = /filename\*?=(?:UTF-8''|\")?([^;\"]+)/i.exec(a), r = decodeURIComponent(s?.[1] ?? `grammar-report-${t}.xlsx`).replace(/\"/g, "");
  return {
    blob: await e.blob(),
    fileName: r
  };
}
async function T() {
  const t = await o(w, {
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
  f as b,
  u as c,
  E as e,
  T as g,
  g as l,
  d as s
};
//# sourceMappingURL=grammar-checker.client-BgEHqsnl.js.map
