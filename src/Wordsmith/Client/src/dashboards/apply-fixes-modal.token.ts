import { UmbModalToken } from "@umbraco-cms/backoffice/modal";
import type { FixChoice } from "../services/fix-basket.js";

export interface ApplyFixesModalData {
  /** The fixes the user added, across however many pages. */
  fixes: Array<FixChoice>;
}

export interface ApplyFixesModalValue {
  /** The ids (results-table row ids) of the fixes that were saved. */
  appliedIds: Array<string>;
  savedPages: number;
  publishedPages: number;
  /** The ids of fixes on pages the user took out of this apply, so they can be taken off the list too. */
  excludedIds: Array<string>;
  /** Pages that couldn't be saved (or whose publishing failed), with why. */
  failedPages: Array<{ pageName: string; message: string }>;
}

export const WORDSMITH_APPLY_FIXES_MODAL_ALIAS = "Wordsmith.Modal.ApplyFixes";

export const WORDSMITH_APPLY_FIXES_MODAL = new UmbModalToken<ApplyFixesModalData, ApplyFixesModalValue>(
  WORDSMITH_APPLY_FIXES_MODAL_ALIAS,
  { modal: { type: "sidebar", size: "large" } },
);
