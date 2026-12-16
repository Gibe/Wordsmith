import { css } from "@umbraco-cms/backoffice/external/lit";
import { Extension } from "@umbraco-cms/backoffice/tiptap";
import { UmbTiptapExtensionApiBase } from "@umbraco-cms/backoffice/tiptap";
import {
  createEmptyStorage,
  createGrammarPlugin,
  pruneEditedIssues,
} from "./grammar-checker.shared.js";
import { GrammarIssuePopover } from "./grammar-checker.tiptap-popover.js";

export default class GrammarCheckerTiptapExtensionApi extends UmbTiptapExtensionApiBase {
  override getStyles() {
    return css`
      .umb-grammar-issue {
        cursor: help;
      }

      /* Spelling issues (Hunspell, in-process): dotted red underline. */
      .umb-grammar-issue--spelling {
        border-bottom: 2px dotted #d44f4f;
        background: color-mix(in srgb, #d44f4f 14%, transparent);
      }

      /* Grammar issues (Umbraco.AI): solid blue underline, distinct from spelling. */
      .umb-grammar-issue--grammar {
        border-bottom: 2px solid #4a7fe7;
        background: color-mix(in srgb, #4a7fe7 16%, transparent);
      }

      /* Fallback styling by issueType, kept for issues without a source (e.g. legacy data). */
      .umb-grammar-issue--style,
      .umb-grammar-issue--other {
        border-bottom: 2px solid #49a36d;
        background: color-mix(in srgb, #49a36d 16%, transparent);
      }
    `;
  }

  override getTiptapExtensions() {
    return [
      Extension.create({
        name: "wordsmithGrammarChecker",
        addStorage() {
          return createEmptyStorage();
        },
        addProseMirrorPlugins() {
          return [createGrammarPlugin()];
        },
        onCreate() {
          // Hover an underlined word for the message, suggested fixes and "Ignore word". It removes
          // itself when the editor is destroyed.
          new GrammarIssuePopover(this.editor);
        },
        onUpdate() {
          // The author edited the text: edited words lose their underline, so keep the stored issues in step.
          pruneEditedIssues(this.editor);
        },
      }),
    ];
  }
}
