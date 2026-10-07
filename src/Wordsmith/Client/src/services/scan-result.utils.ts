import type { GrammarIssue, ScanResult } from "./grammar-checker.types.js";

/** Only Hunspell spelling issues can be dismissed with "Ignore word" - AI findings are phrase-level. */
export function isIgnorableIssue(issue: GrammarIssue): boolean {
  return issue.source === "Hunspell" && issue.issueType === "spelling" && Boolean(issue.originalText);
}

/**
 * Returns a copy of a scan result with every Hunspell spelling issue for `word` (case-insensitive)
 * removed and the issue counts adjusted, so a just-ignored word disappears from an already
 * displayed report without needing a rescan. Pages left with no issues are dropped.
 */
export function withoutIgnoredWord(result: ScanResult, word: string): ScanResult {
  const target = word.trim().toLowerCase();
  const matches = (issue: GrammarIssue) => isIgnorableIssue(issue) && issue.originalText.trim().toLowerCase() === target;

  let removed = 0;
  const pages = result.pages.flatMap((page) => {
    const issues = page.issues.filter((issue) => !matches(issue));
    removed += page.issues.length - issues.length;
    return issues.length === 0 ? [] : [{ ...page, issues, issueCount: issues.length }];
  });

  return { ...result, pages, totalIssues: Math.max(0, result.totalIssues - removed) };
}
