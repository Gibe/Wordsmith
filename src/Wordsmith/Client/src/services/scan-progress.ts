import type { ScanProgress } from "./grammar-checker.types.js";

export interface ScanProgressDescription {
  message: string;
  /** 0-100 when the server has told us how many fields there are, otherwise undefined (indeterminate). */
  percent?: number;
}

/** Elapsed time is only worth showing once a scan has been going for a little while. */
const showElapsedAfterSeconds = 5;

/**
 * Turns the server's scan progress into the line shown under the Scan button. `progress` is
 * undefined until the first poll comes back, and "unknown" when this server has no record of the
 * scan (e.g. a load-balanced site): both just fall back to a general message.
 */
export function describeScanProgress(progress: ScanProgress | undefined, elapsedSeconds = 0): ScanProgressDescription {
  const suffix = elapsedSeconds >= showElapsedAfterSeconds ? ` (${elapsedSeconds}s)` : "";

  if (progress?.state === "running" && progress.total > 0) {
    const { completed, total } = progress;
    const percent = Math.min(100, Math.round((completed / total) * 100));

    if (completed >= total) {
      return { message: `Checked all ${total} text field${total === 1 ? "" : "s"} - saving the report...${suffix}`, percent: 100 };
    }

    return { message: `Checking ${completed} of ${total} text field${total === 1 ? "" : "s"}...${suffix}`, percent };
  }

  if (progress?.state === "complete") {
    return { message: `Saving the report...${suffix}`, percent: 100 };
  }

  return { message: `Scanning content and saving report...${suffix}` };
}

/** A fresh GUID to identify one scan, with a fallback for browsers/contexts without `crypto.randomUUID`. */
export function newScanId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
