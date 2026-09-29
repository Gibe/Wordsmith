/**
 * The engine that found an issue - "Hunspell" for in-process spelling checks, or the configured
 * LLM provider's name for grammar/style checks. Distinct from `issueType`, which is the issue's
 * category ("spelling"/"grammar"/"style"/...).
 */
export type GrammarIssueSource = "Hunspell" | "Gemini" | "OpenAi" | "Anthropic";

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
  segment?: string;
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
 * ASSUMPTION: shape of `GET wordsmith/api/v1/grammar-status`, as specified in
 * the plan/task brief. Not confirmed against the backend controller at the
 * time this was written - check `WordsmithApiController.cs` and adjust if the
 * real response differs (e.g. field names/casing).
 */
export interface GrammarStatus {
  provider: string;
  configured: boolean;
}

/** The four supported grammar provider values, matching the backend `GrammarProvider` enum. */
export type GrammarProviderName = "None" | "Gemini" | "OpenAi" | "Anthropic";

/**
 * Effective grammar provider settings, editable from the backoffice by an admin via
 * `GET/PUT wordsmith/api/v1/grammar-settings`. Admin-only - a non-admin editor's request to
 * these endpoints gets a 403, which the settings UI treats as "hide the settings form".
 */
export interface GrammarSettings {
  provider: GrammarProviderName;
  apiKeyConfigured: boolean;
  model?: string;
  /** "Database" once configured via this UI, otherwise "Configuration" (appsettings.json). */
  source: "Database" | "Configuration";
}

export interface UpdateGrammarSettingsRequest {
  provider: GrammarProviderName;
  /** Omit to keep the currently-stored key untouched; pass "" to clear it. */
  apiKey?: string;
  model?: string;
}
