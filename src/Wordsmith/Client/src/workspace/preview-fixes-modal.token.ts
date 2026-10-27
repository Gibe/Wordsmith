import { UmbModalToken } from "@umbraco-cms/backoffice/modal";
import type { FieldChange, FixFailure } from "../services/fix-locator.js";

export interface PreviewFixesModalData {
  /** What the fixes would change, field by field. */
  changes: Array<FieldChange>;
  /** Fixes that can't be applied, with why. */
  failed: Array<FixFailure>;
}

export interface PreviewFixesModalValue {
  confirmed: true;
}

export const WORDSMITH_PREVIEW_FIXES_MODAL_ALIAS = "Wordsmith.Modal.PreviewFixes";

export const WORDSMITH_PREVIEW_FIXES_MODAL = new UmbModalToken<PreviewFixesModalData, PreviewFixesModalValue>(
  WORDSMITH_PREVIEW_FIXES_MODAL_ALIAS,
  { modal: { type: "sidebar", size: "large" } },
);
