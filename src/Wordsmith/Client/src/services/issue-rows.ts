import type { GrammarIssue, ScanResult } from "./grammar-checker.types.js";

/** One line of the results table: an issue, plus the page it was found on. */
export interface IssueRow {
  /**
   * Identifies the issue within a result, and stays the same when other issues are removed from the
   * result - so a choice made against a row (a fix added to the basket) survives other rows going away.
   */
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

  const seen = new Map<string, number>();

  return result.pages.flatMap((page) =>
    page.issues.map((issue) => {
      // What identifies an issue is where it is, not its position in the list. Two issues can still share
      // all of that, so repeats get a count on the end.
      const key = `${page.pageId}|${issue.propertyAlias}|${issue.offset}|${issue.originalText}`;
      const repeats = seen.get(key) ?? 0;
      seen.set(key, repeats + 1);

      return {
        id: repeats === 0 ? key : `${key}#${repeats}`,
        pageId: page.pageId,
        pageName: page.pageName,
        editPath: page.editPath,
        issue,
      };
    }),
  );
}

/**
 * A copy of the result without the issues whose rows have these ids (fixes that have been applied, say), with
 * the counts adjusted. Pages left with no issues are dropped. The result passed in is not changed.
 */
export function withoutIssues(result: ScanResult, rowIds: ReadonlySet<string>): ScanResult {
  const removed = new Set(flattenIssues(result).filter((row) => rowIds.has(row.id)).map((row) => row.issue));
  if (removed.size === 0) {
    return result;
  }

  const pages = result.pages.flatMap((page) => {
    const issues = page.issues.filter((issue) => !removed.has(issue));
    return issues.length === 0 ? [] : [{ ...page, issues, issueCount: issues.length }];
  });

  return { ...result, pages, totalIssues: Math.max(0, result.totalIssues - removed.size) };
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
