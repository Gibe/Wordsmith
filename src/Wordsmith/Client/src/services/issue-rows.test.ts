import { describe, expect, it } from "vitest";
import type { GrammarIssue, ScanResult } from "./grammar-checker.types.js";
import { flattenIssues, pageCount, pageSlice, withOccurrenceIndexes } from "./issue-rows.js";

function issue(originalText: string): GrammarIssue {
  return {
    propertyAlias: "body",
    issueType: "spelling",
    source: "Hunspell",
    message: "",
    originalText,
    suggestions: [],
    offset: 0,
    length: originalText.length,
  };
}

function scan(...pages: Array<{ id: string; name: string; issues: Array<string> }>): ScanResult {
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
      issues: page.issues.map(issue),
    })),
  };
}

describe("flattenIssues", () => {
  it("returns nothing when there is no result", () => {
    expect(flattenIssues(undefined)).toEqual([]);
  });

  it("lists every issue in page order, then issue order, with its page", () => {
    const rows = flattenIssues(
      scan({ id: "a", name: "About Us", issues: ["one", "two"] }, { id: "b", name: "Careers", issues: ["three"] }),
    );

    expect(rows.map((row) => [row.pageName, row.issue.originalText])).toEqual([
      ["About Us", "one"],
      ["About Us", "two"],
      ["Careers", "three"],
    ]);
    expect(rows[2].editPath).toBe("/edit/b");
  });

  it("gives every row a unique id", () => {
    const rows = flattenIssues(scan({ id: "a", name: "A", issues: ["x", "x"] }, { id: "b", name: "B", issues: ["x"] }));

    expect(new Set(rows.map((row) => row.id)).size).toBe(3);
  });

  it("skips pages with no issues", () => {
    expect(flattenIssues(scan({ id: "a", name: "Empty", issues: [] }))).toEqual([]);
  });
});

describe("withOccurrenceIndexes", () => {
  function withIndexes(): ScanResult {
    const result = scan({ id: "p1", name: "Page 1", issues: ["teh", "teh", "wrongg"] });
    result.pages[0].issues[0].occurrenceIndex = 0;
    result.pages[0].issues[1].occurrenceIndex = 1;
    result.pages[0].issues[2].occurrenceIndex = 0;
    return result;
  }

  it("gives the named issues their new occurrence number and leaves the rest", () => {
    const result = withIndexes();
    const rows = flattenIssues(result);

    const updated = withOccurrenceIndexes(result, new Map([[rows[1].id, 0]]));

    expect(updated.pages[0].issues.map((i) => i.occurrenceIndex)).toEqual([0, 0, 0]);
  });

  it("can clear the number when it isn't known", () => {
    const result = withIndexes();
    const rows = flattenIssues(result);

    const updated = withOccurrenceIndexes(result, new Map([[rows[0].id, null]]));

    expect(updated.pages[0].issues[0].occurrenceIndex).toBeNull();
  });

  it("doesn't change the result passed in, and keeps row ids the same", () => {
    const result = withIndexes();
    const rows = flattenIssues(result);

    const updated = withOccurrenceIndexes(result, new Map([[rows[1].id, 0]]));

    expect(result.pages[0].issues[1].occurrenceIndex).toBe(1);
    expect(flattenIssues(updated).map((row) => row.id)).toEqual(rows.map((row) => row.id));
  });

  it("returns the same result when there is nothing to change", () => {
    const result = withIndexes();

    expect(withOccurrenceIndexes(result, new Map())).toBe(result);
  });
});

describe("pageCount", () => {
  it.each([
    [0, 25, 1],
    [1, 25, 1],
    [25, 25, 1],
    [26, 25, 2],
    [100, 25, 4],
  ])("%i items at %i per page is %i page(s)", (total, size, expected) => {
    expect(pageCount(total, size)).toBe(expected);
  });

  it("treats a nonsense page size as 1", () => {
    expect(pageCount(3, 0)).toBe(3);
  });
});

describe("pageSlice", () => {
  const items = Array.from({ length: 7 }, (_, index) => index + 1);

  it("returns the items on the requested page", () => {
    expect(pageSlice(items, 1, 3)).toEqual([1, 2, 3]);
    expect(pageSlice(items, 2, 3)).toEqual([4, 5, 6]);
    expect(pageSlice(items, 3, 3)).toEqual([7]);
  });

  it("clamps a page that is out of range", () => {
    expect(pageSlice(items, 99, 3)).toEqual([7]);
    expect(pageSlice(items, 0, 3)).toEqual([1, 2, 3]);
  });

  it("returns an empty page for no items", () => {
    expect(pageSlice([], 1, 3)).toEqual([]);
  });
});
