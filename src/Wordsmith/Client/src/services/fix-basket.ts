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

/**
 * The added fixes, brought up to date with the rows they came from: a fix whose issue has gone from the results is
 * dropped, and the rest take the row's current occurrence number (applying other fixes can change it). Keeps the
 * suggestion chosen. Returns the same map if nothing differs.
 */
export function refreshChoices(rows: ReadonlyArray<IssueRow>, choices: ReadonlyMap<string, FixChoice>): ReadonlyMap<string, FixChoice> {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const refreshed = new Map<string, FixChoice>();

  for (const [id, choice] of choices) {
    const row = byId.get(id);
    if (row) {
      refreshed.set(id, toFixChoice(row, choice.suggestion));
    }
  }

  const unchanged =
    refreshed.size === choices.size &&
    [...refreshed].every(([id, choice]) => choices.get(id)?.occurrenceIndex === choice.occurrenceIndex);
  return unchanged ? choices : refreshed;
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
