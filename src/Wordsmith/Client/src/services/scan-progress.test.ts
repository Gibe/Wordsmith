import { afterEach, describe, expect, it, vi } from "vitest";
import type { ScanProgress } from "./grammar-checker.types.js";
import { describeScanProgress, newScanId } from "./scan-progress.js";

const progress = (state: ScanProgress["state"], completed = 0, total = 0): ScanProgress => ({ state, completed, total });

describe("describeScanProgress", () => {
  it("falls back to a general message before the first poll or when the scan is unknown", () => {
    expect(describeScanProgress(undefined)).toEqual({ message: "Scanning content and saving report..." });
    expect(describeScanProgress(progress("unknown"))).toEqual({ message: "Scanning content and saving report..." });
    expect(describeScanProgress(progress("starting"))).toEqual({ message: "Scanning content and saving report..." });
  });

  it("shows how many fields have been checked, with a percentage", () => {
    expect(describeScanProgress(progress("running", 3, 8))).toEqual({
      message: "Checking 3 of 8 text fields...",
      percent: 38,
    });
  });

  it("uses the singular for one field", () => {
    expect(describeScanProgress(progress("running", 0, 1)).message).toBe("Checking 0 of 1 text field...");
  });

  it("says the report is being saved once every field is checked", () => {
    expect(describeScanProgress(progress("running", 8, 8))).toEqual({
      message: "Checked all 8 text fields - saving the report...",
      percent: 100,
    });
    expect(describeScanProgress(progress("complete", 8, 8))).toEqual({ message: "Saving the report...", percent: 100 });
  });

  it("adds the elapsed time only after a few seconds", () => {
    expect(describeScanProgress(progress("running", 1, 8), 4).message).toBe("Checking 1 of 8 text fields...");
    expect(describeScanProgress(progress("running", 1, 8), 12).message).toBe("Checking 1 of 8 text fields... (12s)");
    expect(describeScanProgress(undefined, 30).message).toBe("Scanning content and saving report... (30s)");
  });

  it("never reports more than 100%", () => {
    expect(describeScanProgress(progress("running", 9, 8)).percent).toBe(100);
  });
});

describe("newScanId", () => {
  const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  afterEach(() => vi.unstubAllGlobals());

  it("returns a version 4 GUID", () => {
    expect(newScanId()).toMatch(guid);
  });

  it("still returns one when crypto.randomUUID isn't available", () => {
    vi.stubGlobal("crypto", { getRandomValues: (bytes: Uint8Array) => bytes.fill(171) });

    expect(newScanId()).toMatch(guid);
  });

  it("returns a different id each time", () => {
    expect(newScanId()).not.toBe(newScanId());
  });
});
