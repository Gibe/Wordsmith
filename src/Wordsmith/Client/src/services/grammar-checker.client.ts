import { backofficeFetch } from "./backoffice-auth.js";
import type {
  GrammarSettings,
  GrammarStatus,
  ScanReportSummary,
  ScanResult,
  UpdateGrammarSettingsRequest,
} from "./grammar-checker.types.js";

const scanEndpoint = "/umbraco/wordsmith/api/v1/scan";
const reportsEndpoint = "/umbraco/wordsmith/api/v1/reports";
const nodeScanEndpoint = "/umbraco/wordsmith/api/v1/scan-node";
const grammarStatusEndpoint = "/umbraco/wordsmith/api/v1/grammar-status";
const grammarSettingsEndpoint = "/umbraco/wordsmith/api/v1/grammar-settings";

export async function scanSite(): Promise<ScanResult> {
  const response = await backofficeFetch(scanEndpoint, {
    method: "GET",
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "The grammar scan request failed.");
  }

  return (await response.json()) as ScanResult;
}

export async function scanNode(contentKey: string): Promise<ScanResult> {
  const response = await backofficeFetch(`${nodeScanEndpoint}/${contentKey}`, {
    method: "GET",
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "The page grammar scan request failed.");
  }

  return (await response.json()) as ScanResult;
}

export async function listReports(): Promise<Array<ScanReportSummary>> {
  const response = await backofficeFetch(reportsEndpoint, {
    method: "GET",
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "The report history request failed.");
  }

  return (await response.json()) as Array<ScanReportSummary>;
}

export async function getReport(reportId: string): Promise<ScanResult> {
  const response = await backofficeFetch(`${reportsEndpoint}/${reportId}`, {
    method: "GET",
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "The report request failed.");
  }

  return (await response.json()) as ScanResult;
}

export async function exportReport(reportId: string): Promise<{ blob: Blob; fileName: string }> {
  const response = await backofficeFetch(`${reportsEndpoint}/${reportId}/export`, {
    method: "GET",
    headers: {
      Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "The report export failed.");
  }

  const contentDisposition = response.headers.get("Content-Disposition") ?? "";
  const fileNameMatch = /filename\*?=(?:UTF-8''|\")?([^;\"]+)/i.exec(contentDisposition);
  const fileName = decodeURIComponent(fileNameMatch?.[1] ?? `grammar-report-${reportId}.xlsx`).replace(/\"/g, "");

  return {
    blob: await response.blob(),
    fileName,
  };
}

/**
 * ASSUMPTION: calls `GET wordsmith/api/v1/grammar-status`, an endpoint not
 * present in the prototype - added per the plan for the BYO-key grammar
 * settings display. If the backend hasn't added it yet, this call will 404
 * and the settings UI shows its error state rather than failing to build.
 */
export async function getGrammarStatus(): Promise<GrammarStatus> {
  const response = await backofficeFetch(grammarStatusEndpoint, {
    method: "GET",
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "The grammar status request failed.");
  }

  return (await response.json()) as GrammarStatus;
}

/**
 * Admin-only. Returns null (rather than throwing) on a 403 - the caller uses this to decide
 * whether to show the settings form at all, since non-admin editors shouldn't see it.
 */
export async function getGrammarSettings(): Promise<GrammarSettings | null> {
  const response = await backofficeFetch(grammarSettingsEndpoint, {
    method: "GET",
  });

  if (response.status === 403) {
    return null;
  }

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "The grammar settings request failed.");
  }

  return (await response.json()) as GrammarSettings;
}

export async function updateGrammarSettings(request: UpdateGrammarSettingsRequest): Promise<GrammarSettings> {
  const response = await backofficeFetch(grammarSettingsEndpoint, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Saving the grammar settings failed.");
  }

  return (await response.json()) as GrammarSettings;
}
