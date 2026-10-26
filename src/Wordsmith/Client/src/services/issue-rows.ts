import type { GrammarIssue, ScanResult } from "./grammar-checker.types.js";

/** One line of the results table: an issue, plus the page it was found on. */
export interface IssueRow {
  /** Unique within a result, so a table can key its rows. */
  id: string;
  pageId: string;
  pageName: string;
  editPath: string;
  issue: GrammarIssue;
}

/** Flattens a scan result's pages into one list of rows, in page order then issue order. */
export function flattenIssues(result?: ScanResult): Array<IssueRow> {
  if (!result) {
    return [];
  }

  return result.pages.flatMap((page) =>
    page.issues.map((issue, index) => ({
      id: `${page.pageId}:${index}`,
      pageId: page.pageId,
      pageName: page.pageName,
      editPath: page.editPath,
      issue,
    })),
  );
}

/** How many pages of `pageSize` it takes to show `total` items; always at least 1. */
export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
}

/** The items on a 1-based page. A page past the end is clamped to the last page. */
export function pageSlice<T>(items: ReadonlyArray<T>, page: number, pageSize: number): Array<T> {
  const size = Math.max(1, pageSize);
  const current = Math.min(Math.max(1, page), pageCount(items.length, size));
  return items.slice((current - 1) * size, current * size);
}
