import { b as a } from "./backoffice-auth-DOfW15Vs.js";
import { css as l } from "@umbraco-cms/backoffice/external/lit";
const s = "/umbraco/wordsmith/api/v1/scan", o = "/umbraco/wordsmith/api/v1/reports", p = "/umbraco/wordsmith/api/v1/scan-progress", m = "/umbraco/wordsmith/api/v1/scan-node", d = "/umbraco/wordsmith/api/v1/grammar-status";
async function h(r) {
  const e = await a(r ? `${s}?scanId=${encodeURIComponent(r)}` : s, {
    method: "GET"
  });
  if (!e.ok) {
    const t = await e.text();
    throw new Error(t || "The grammar scan request failed.");
  }
  return await e.json();
}
async function w(r) {
  const e = await a(`${p}/${encodeURIComponent(r)}`, {
    method: "GET"
  });
  if (!e.ok)
    throw new Error("The scan progress request failed.");
  return await e.json();
}
async function f(r) {
  const e = await a(`${m}/${r}`, {
    method: "GET"
  });
  if (!e.ok) {
    const t = await e.text();
    throw new Error(t || "The page grammar scan request failed.");
  }
  return await e.json();
}
async function x() {
  const r = await a(o, {
    method: "GET"
  });
  if (!r.ok) {
    const e = await r.text();
    throw new Error(e || "The report history request failed.");
  }
  return await r.json();
}
async function b(r) {
  const e = await a(`${o}/${r}`, {
    method: "GET"
  });
  if (!e.ok) {
    const t = await e.text();
    throw new Error(t || "The report request failed.");
  }
  return await e.json();
}
async function v(r) {
  const e = await a(`${o}/${r}/export`, {
    method: "GET",
    headers: {
      Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    }
  });
  if (!e.ok) {
    const c = await e.text();
    throw new Error(c || "The report export failed.");
  }
  const t = e.headers.get("Content-Disposition") ?? "", i = /filename\*?=(?:UTF-8''|\")?([^;\"]+)/i.exec(t), n = decodeURIComponent(i?.[1] ?? `grammar-report-${r}.xlsx`).replace(/\"/g, "");
  return {
    blob: await e.blob(),
    fileName: n
  };
}
async function y() {
  const r = await a(d, {
    method: "GET"
  });
  if (!r.ok) {
    const e = await r.text();
    throw new Error(e || "The grammar status request failed.");
  }
  return await r.json();
}
const k = l`
  :host {
    --wordsmith-spelling-bg: #fbe0e0;
    --wordsmith-spelling-text: #8a2626;
    --wordsmith-grammar-bg: #e6f0ff;
    --wordsmith-grammar-text: #224d8f;
    --wordsmith-style-bg: #e9f8ef;
    --wordsmith-style-text: #21613c;
    --wordsmith-other-bg: #eff2f5;
    --wordsmith-other-text: #495865;
    --wordsmith-flagged: #a61b1b;
    --wordsmith-suggested: #1c7a3c;
  }

  .pill {
    display: inline-block;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.6;
    padding: 0 10px;
    text-transform: capitalize;
    white-space: nowrap;
    background: var(--wordsmith-other-bg);
    color: var(--wordsmith-other-text);
  }

  .pill--spelling {
    background: var(--wordsmith-spelling-bg);
    color: var(--wordsmith-spelling-text);
  }

  .pill--grammar {
    background: var(--wordsmith-grammar-bg);
    color: var(--wordsmith-grammar-text);
  }

  .pill--style {
    background: var(--wordsmith-style-bg);
    color: var(--wordsmith-style-text);
  }

  /* Source pills: Hunspell is the spelling engine, Umbraco.AI the grammar/style one. */
  .pill--source-hunspell {
    background: var(--wordsmith-spelling-bg);
    color: var(--wordsmith-spelling-text);
  }

  .pill--source-umbraco-ai {
    background: var(--wordsmith-grammar-bg);
    color: var(--wordsmith-grammar-text);
  }

  .status-message {
    color: var(--uui-color-text-alt, #53606c);
  }

  .status-ok {
    color: #1b6a44;
    font-weight: 600;
  }

  .status-warning {
    color: #8a4b00;
    font-weight: 600;
  }

  .error-message {
    color: var(--wordsmith-flagged);
    font-weight: 600;
  }

  .loading-message {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .loading-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    line-height: 0;
  }

  .loading-icon uui-loader-circle {
    display: block;
    margin: 0;
    font-size: 16px;
    --uui-loader-circle-size: 16px;
  }

  .summary-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: var(--uui-size-space-4, 12px);
    margin-top: var(--uui-size-space-4, 12px);
  }

  .summary-card {
    border-radius: var(--uui-border-radius, 3px);
    background: var(--uui-color-surface-alt, #f3f5f7);
    padding: var(--uui-size-space-4, 12px) var(--uui-size-space-5, 16px);
  }

  .summary-label {
    display: block;
    color: var(--uui-color-text-alt, #53606c);
    font-size: 12px;
    margin-bottom: 4px;
    text-transform: uppercase;
  }

  .summary-card strong {
    font-size: var(--uui-type-h4-size, 20px);
  }

  .report-meta {
    display: flex;
    flex-wrap: wrap;
    gap: var(--uui-size-space-4, 12px);
    color: var(--uui-color-text-alt, #53606c);
    font-size: 13px;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--uui-size-space-3, 8px);
    align-items: center;
  }

  code {
    background: var(--uui-color-surface-alt, #f3f5f7);
    border-radius: 3px;
    padding: 0 4px;
  }
`;
export {
  b as a,
  y as b,
  f as c,
  v as e,
  w as g,
  x as l,
  h as s,
  k as w
};
//# sourceMappingURL=wordsmith-styles-BCo4Vcgo.js.map
