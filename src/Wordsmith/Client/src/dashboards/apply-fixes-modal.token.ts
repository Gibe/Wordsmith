import { UmbModalToken } from "@umbraco-cms/backoffice/modal";
import type { FixChoice } from "../services/fix-basket.js";
import type { RebasedOccurrence } from "../services/fix-locator.js";

export interface ApplyFixesModalData {
  /** The fixes the user added, across however many pages. */
  fixes: Array<FixChoice>;
  /**
   * The other fixable issues on the same pages, which aren't being applied now. Fixing text changes which occurrence
   * of the same text they are, and the overlay works out the new numbers for them.
   */
  others: Array<FixChoice>;
}

export interface ApplyFixesModalValue {
  /** The ids (results-table row ids) of the fixes that were saved. */
  appliedIds: Array<string>;
  savedPages: number;
  publishedPages: number;
  /** The ids of fixes on pages the user took out of this apply, so they can be taken off the list too. */
  excludedIds: Array<string>;
  /** The occurrence number each remaining issue on a saved page should use from now on. */
  rebased: Array<RebasedOccurrence>;
  /** Pages that couldn't be saved (or whose publishing failed), with why. */
  failedPages: Array<{ pageName: string; message: string }>;
}

export const WORDSMITH_APPLY_FIXES_MODAL_ALIAS = "Wordsmith.Modal.ApplyFixes";

export const WORDSMITH_APPLY_FIXES_MODAL = new UmbModalToken<ApplyFixesModalData, ApplyFixesModalValue>(
  WORDSMITH_APPLY_FIXES_MODAL_ALIAS,
  { modal: { type: "sidebar", size: "large" } },
);
