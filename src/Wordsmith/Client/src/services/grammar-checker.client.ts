import { backofficeFetch } from "./backoffice-auth.js";
import type {
  GrammarStatus,
  ScanProgress,
  ScanReportSummary,
  ScanResult,
} from "./grammar-checker.types.js";

const scanEndpoint = "/umbraco/wordsmith/api/v1/scan";
const reportsEndpoint = "/umbraco/wordsmith/api/v1/reports";
const scanProgressEndpoint = "/umbraco/wordsmith/api/v1/scan-progress";
const nodeScanEndpoint = "/umbraco/wordsmith/api/v1/scan-node";
const grammarStatusEndpoint = "/umbraco/wordsmith/api/v1/grammar-status";

/**
 * Scans the whole site. Pass a `scanId` (see `newScanId`) to be able to follow the scan's progress with
 * `getScanProgress` while this request is still running.
 */
export async function scanSite(scanId?: string, changesOnly = false): Promise<ScanResult> {
  const query = new URLSearchParams();
  if (scanId) {
    query.set("scanId", scanId);
  }
  if (changesOnly) {
    query.set("changesOnly", "true");
  }

  const response = await backofficeFetch(query.size > 0 ? `${scanEndpoint}?${query}` : scanEndpoint, {
    method: "GET",
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "The grammar scan request failed.");
  }

  return (await response.json()) as ScanResult;
}

export async function getScanProgress(scanId: string): Promise<ScanProgress> {
  const response = await backofficeFetch(`${scanProgressEndpoint}/${encodeURIComponent(scanId)}`, {
    method: "GET",
  });

  if (!response.ok) {
    throw new Error("The scan progress request failed.");
  }

  return (await response.json()) as ScanProgress;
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
