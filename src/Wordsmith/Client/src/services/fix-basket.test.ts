import { describe, expect, it } from "vitest";
import type { GrammarIssue, ScanResult } from "./grammar-checker.types.js";
import { flattenIssues, withoutIssues } from "./issue-rows.js";
import { groupByPage, isFixable, refreshChoices, suggestionsFor, summariseChoices, toFixChoice, toFixRequest } from "./fix-basket.js";

function issue(originalText: string, overrides: Partial<GrammarIssue> = {}): GrammarIssue {
  return {
    propertyAlias: "body",
    issueType: "spelling",
    source: "Hunspell",
    message: "",
    originalText,
    suggestions: ["fixed"],
    offset: 0,
    length: originalText.length,
    ...overrides,
  };
}

function scan(...pages: Array<{ id: string; name: string; issues: Array<GrammarIssue> }>): ScanResult {
  return {
    totalNodesScanned: pages.length,
    totalPropertiesChecked: pages.length,
    totalIssues: pages.reduce((sum, page) => sum + page.issues.length, 0),
    warnings: [],
    pages: pages.map((page) => ({
      pageId: page.id,
      pageName: page.name,
      contentTypeAlias: "page",
      editPath: `/edit/${page.id}`,
      issueCount: page.issues.length,
      issues: page.issues,
    })),
  };
}

describe("refreshChoices", () => {
  it("brings each choice up to date with its row, keeping the suggestion chosen", () => {
    const result = scan({ id: "a", name: "A", issues: [issue("teh", { suggestions: ["the", "tea"], occurrenceIndex: 1 })] });
    const [row] = flattenIssues(result);
    const choices = new Map([[row.id, toFixChoice(row, "tea")]]);

    const updated = flattenIssues({ ...result, pages: [{ ...result.pages[0], issues: [{ ...row.issue, occurrenceIndex: 0 }] }] });
    const refreshed = refreshChoices(updated, choices);

    expect(refreshed.get(row.id)).toMatchObject({ suggestion: "tea", occurrenceIndex: 0 });
  });

  it("drops a choice whose row is gone", () => {
    const result = scan({ id: "a", name: "A", issues: [issue("one", { offset: 0 }), issue("two", { offset: 10 })] });
    const rows = flattenIssues(result);
    const choices = new Map(rows.map((row) => [row.id, toFixChoice(row, "x")]));

    const refreshed = refreshChoices([rows[0]], choices);

    expect([...refreshed.keys()]).toEqual([rows[0].id]);
  });

  it("returns the same map when nothing has changed", () => {
    const result = scan({ id: "a", name: "A", issues: [issue("one")] });
    const [row] = flattenIssues(result);
    const choices = new Map([[row.id, toFixChoice(row, "x")]]);

    expect(refreshChoices([row], choices)).toBe(choices);
  });
});

describe("row ids", () => {
  it("stay the same when other issues are removed from the result", () => {
    const result = scan({ id: "a", name: "A", issues: [issue("one", { offset: 0 }), issue("two", { offset: 10 }), issue("three", { offset: 20 })] });
    const before = flattenIssues(result);

    const after = flattenIssues(withoutIssues(result, new Set([before[0].id])));

    expect(after.map((row) => row.id)).toEqual([before[1].id, before[2].id]);
  });

  it("stay unique for issues that share everything", () => {
    const rows = flattenIssues(scan({ id: "a", name: "A", issues: [issue("x"), issue("x")] }));

    expect(new Set(rows.map((row) => row.id)).size).toBe(2);
  });
});

describe("withoutIssues", () => {
  const result = scan(
    { id: "a", name: "A", issues: [issue("one", { offset: 0 }), issue("two", { offset: 10 })] },
    { id: "b", name: "B", issues: [issue("three")] },
  );

  it("removes the issues and adjusts the counts", () => {
    const rows = flattenIssues(result);

    const updated = withoutIssues(result, new Set([rows[0].id]));

    expect(updated.totalIssues).toBe(2);
    expect(updated.pages[0].issueCount).toBe(1);
    expect(updated.pages[0].issues.map((i) => i.originalText)).toEqual(["two"]);
  });

  it("drops a page left with no issues", () => {
    const rows = flattenIssues(result);

    const updated = withoutIssues(result, new Set([rows[2].id]));

    expect(updated.pages.map((page) => page.pageId)).toEqual(["a"]);
  });

  it("doesn't change the result it was given", () => {
    const snapshot = JSON.parse(JSON.stringify(result));

    withoutIssues(result, new Set([flattenIssues(result)[0].id]));

    expect(result).toEqual(snapshot);
  });

  it("returns the same result when nothing matches", () => {
    expect(withoutIssues(result, new Set(["nope"]))).toBe(result);
  });
});

describe("isFixable and suggestionsFor", () => {
  it("needs flagged text and a real suggestion", () => {
    expect(isFixable(issue("teh"))).toBe(true);
    expect(isFixable(issue("teh", { suggestions: [] }))).toBe(false);
    expect(isFixable(issue("teh", { suggestions: [""] }))).toBe(false);
    expect(isFixable(issue("", { suggestions: ["the"] }))).toBe(false);
  });

  it("lists distinct, non-blank suggestions in order", () => {
    expect(suggestionsFor(issue("teh", { suggestions: ["the", "", "ten", "the"] }))).toEqual(["the", "ten"]);
  });
});

describe("choices", () => {
  const result = scan({ id: "page-a", name: "About Us", issues: [issue("compnay", { occurrenceIndex: 2, propertyAlias: "blocks > block[0] > heading" })] });
  const row = flattenIssues(result)[0];

  it("carry everything needed to apply the fix", () => {
    expect(toFixChoice(row, "company")).toEqual({
      id: row.id,
      pageId: "page-a",
      pageName: "About Us",
      editPath: "/edit/page-a",
      propertyPath: "blocks > block[0] > heading",
      originalText: "compnay",
      suggestion: "company",
      occurrenceIndex: 2,
    });
  });

  it("become the request the locator takes", () => {
    expect(toFixRequest(toFixChoice(row, "company"))).toEqual({
      id: row.id,
      propertyPath: "blocks > block[0] > heading",
      originalText: "compnay",
      suggestion: "company",
      occurrenceIndex: 2,
    });
  });

  it("group by page and are counted", () => {
    const rowB = { ...row, id: "other", pageId: "page-b", pageName: "Careers" };
    const choices = [toFixChoice(row, "x"), toFixChoice(rowB, "y"), toFixChoice({ ...row, id: "again" }, "z")];

    expect(groupByPage(choices).map((page) => [page.pageName, page.choices.length])).toEqual([
      ["About Us", 2],
      ["Careers", 1],
    ]);
    expect(summariseChoices(choices)).toEqual({ fixes: 3, pages: 2 });
  });
});
