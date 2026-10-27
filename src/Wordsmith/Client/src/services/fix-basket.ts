import type { FixRequest } from "./fix-locator.js";
import type { GrammarIssue } from "./grammar-checker.types.js";
import type { IssueRow } from "./issue-rows.js";

/** A fix the user has added to the basket: which issue, on which page, and the suggestion they chose. */
export interface FixChoice {
  /** The results-table row's id. */
  id: string;
  pageId: string;
  pageName: string;
  editPath: string;
  propertyPath: string;
  originalText: string;
  suggestion: string;
  occurrenceIndex?: number | null;
}

/** Whether an issue offers something to apply: flagged text, and at least one suggestion that isn't empty. */
export function isFixable(issue: GrammarIssue): boolean {
  return Boolean(issue.originalText) && issue.suggestions.some((suggestion) => suggestion.length > 0);
}

/** The suggestions a person can choose between, without blanks or repeats, best first. */
export function suggestionsFor(issue: GrammarIssue): Array<string> {
  return [...new Set(issue.suggestions.filter((suggestion) => suggestion.length > 0))];
}

export function toFixChoice(row: IssueRow, suggestion: string): FixChoice {
  return {
    id: row.id,
    pageId: row.pageId,
    pageName: row.pageName,
    editPath: row.editPath,
    propertyPath: row.issue.propertyAlias,
    originalText: row.issue.originalText,
    suggestion,
    occurrenceIndex: row.issue.occurrenceIndex,
  };
}

export function toFixRequest(choice: FixChoice): FixRequest {
  return {
    id: choice.id,
    propertyPath: choice.propertyPath,
    originalText: choice.originalText,
    suggestion: choice.suggestion,
    occurrenceIndex: choice.occurrenceIndex,
  };
}

export interface PageFixes {
  pageId: string;
  pageName: string;
  editPath: string;
  choices: Array<FixChoice>;
}

/** The choices grouped by page, in the order the pages were first chosen from. */
export function groupByPage(choices: ReadonlyArray<FixChoice>): Array<PageFixes> {
  const pages = new Map<string, PageFixes>();
  for (const choice of choices) {
    const page = pages.get(choice.pageId) ?? { pageId: choice.pageId, pageName: choice.pageName, editPath: choice.editPath, choices: [] };
    page.choices.push(choice);
    pages.set(choice.pageId, page);
  }

  return [...pages.values()];
}

/** "3 fixes added across 2 pages", as the counts behind it. */
export function summariseChoices(choices: ReadonlyArray<FixChoice>): { fixes: number; pages: number } {
  return { fixes: choices.length, pages: new Set(choices.map((choice) => choice.pageId)).size };
}
