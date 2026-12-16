/**
 * The engine that found an issue - "Hunspell" for in-process spelling checks, or "Umbraco.AI" for
 * grammar/style checks (powered by whichever provider the admin configured in Umbraco.AI's own
 * backoffice settings). Distinct from `issueType`, which is the issue's category
 * ("spelling"/"grammar"/"style"/...).
 */
export type GrammarIssueSource = "Hunspell" | "Umbraco.AI";

export interface GrammarIssue {
  propertyAlias: string;
  issueType: string;
  /** Which engine raised this issue. See `GrammarIssueSource`. */
  source: GrammarIssueSource;
  message: string;
  originalText: string;
  suggestions: Array<string>;
  offset: number;
  length: number;
  /** Which occurrence of `originalText` in the field this is (0 = first). Missing in reports saved before it was recorded. */
  occurrenceIndex?: number | null;
}

export interface PageScanResult {
  /** The content node's GUID key (serialized as a string), not a numeric ID. */
  pageId: string;
  pageName: string;
  contentTypeAlias: string;
  editPath: string;
  issueCount: number;
  issues: Array<GrammarIssue>;
}

export interface ScanResult {
  reportId?: string;
  createdAt?: string;
  totalNodesScanned: number;
  totalPropertiesChecked: number;
  totalIssues: number;
  pages: Array<PageScanResult>;
  warnings: Array<string>;
  /** Set when only the pages edited since the previous report were checked again: how many that was. */
  nodesRechecked?: number | null;
}

export interface ScanReportSummary {
  reportId: string;
  createdAt: string;
  totalNodesScanned: number;
  totalPropertiesChecked: number;
  totalIssues: number;
  pageCount: number;
  warningCount: number;
}

export interface EditorGrammarCheckRequest {
  contentKey?: string;
  contentId?: number;
  propertyAlias?: string;
  culture?: string;
  html?: string;
  text?: string;
}

export interface EditorGrammarCheckResult {
  propertyAlias: string;
  issues: Array<GrammarIssue>;
  warnings: Array<string>;
  checkedTextLength: number;
}

/**
 * Shape of `GET wordsmith/api/v1/grammar-status`. `configured` reflects whether an Umbraco.AI
 * Profile aliased `wordsmith-grammar-check` exists (a cheap lookup, not a live AI call) -
 * provider/model/credentials are entirely Umbraco.AI's concern now.
 */
export interface GrammarStatus {
  provider: string;
  configured: boolean;
}

/**
 * Shape of `GET wordsmith/api/v1/scan-progress/{scanId}`: how far a running site scan has got.
 * `unknown` means this server has no record of that scan (it is not running here, or finished long ago).
 */
export interface ScanProgress {
  state: "unknown" | "starting" | "running" | "complete";
  completed: number;
  total: number;
}

/**
 * Shape of `GET wordsmith/api/v1/ignored-words` (and of the POST/DELETE responses): the site-wide
 * spelling ignore list, plus whether the current user is an administrator and so may change it.
 */
export interface IgnoredWords {
  words: Array<string>;
  canManage: boolean;
}
