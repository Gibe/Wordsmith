import { describe, expect, it } from "vitest";
import type { GrammarIssue, ScanResult } from "./grammar-checker.types.js";
import { isIgnorableIssue, withoutIgnoredWord } from "./scan-result.utils.js";

function issue(originalText: string, overrides: Partial<GrammarIssue> = {}): GrammarIssue {
  return {
    propertyAlias: "body",
    issueType: "spelling",
    source: "Hunspell",
    message: "",
    originalText,
    suggestions: [],
    offset: 0,
    length: originalText.length,
    ...overrides,
  };
}

function scan(...pages: Array<Array<GrammarIssue>>): ScanResult {
  return {
    totalNodesScanned: pages.length,
    totalPropertiesChecked: pages.length,
    totalIssues: pages.flat().length,
    warnings: [],
    pages: pages.map((issues, index) => ({
      pageId: `page-${index}`,
      pageName: `Page ${index}`,
      contentTypeAlias: "page",
      editPath: "/",
      issueCount: issues.length,
      issues,
    })),
  };
}

describe("isIgnorableIssue", () => {
  it("accepts Hunspell spelling issues only", () => {
    expect(isIgnorableIssue(issue("Gibe"))).toBe(true);
    expect(isIgnorableIssue(issue("Gibe", { source: "Umbraco.AI" }))).toBe(false);
    expect(isIgnorableIssue(issue("Gibe", { issueType: "grammar" }))).toBe(false);
    expect(isIgnorableIssue(issue(""))).toBe(false);
  });
});

describe("withoutIgnoredWord", () => {
  it("removes matching issues case-insensitively and adjusts the counts", () => {
    const result = withoutIgnoredWord(scan([issue("Gibe"), issue("teh")], [issue("gibe")]), "GIBE");

    expect(result.totalIssues).toBe(1);
    expect(result.pages).toHaveLength(1);
    expect(result.pages[0].issues.map((i) => i.originalText)).toEqual(["teh"]);
    expect(result.pages[0].issueCount).toBe(1);
  });

  it("leaves AI issues for the same text alone", () => {
    const result = withoutIgnoredWord(scan([issue("Gibe", { source: "Umbraco.AI" })]), "Gibe");

    expect(result.totalIssues).toBe(1);
  });

  it("does not mutate the original result", () => {
    const original = scan([issue("Gibe")]);

    withoutIgnoredWord(original, "Gibe");

    expect(original.totalIssues).toBe(1);
    expect(original.pages).toHaveLength(1);
  });
});
