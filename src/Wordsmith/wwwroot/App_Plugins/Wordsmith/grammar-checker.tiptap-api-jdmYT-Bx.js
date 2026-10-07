import { css as r } from "@umbraco-cms/backoffice/external/lit";
import { UmbTiptapExtensionApiBase as e, Extension as a } from "@umbraco-cms/backoffice/tiptap";
import { c as s, a as t } from "./grammar-checker.shared-BMGRWhjC.js";
class u extends e {
  getStyles() {
    return r`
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
  getTiptapExtensions() {
    return [
      a.create({
        name: "wordsmithGrammarChecker",
        addStorage() {
          return t();
        },
        addProseMirrorPlugins() {
          return [s()];
        }
      })
    ];
  }
}
export {
  u as default
};
//# sourceMappingURL=grammar-checker.tiptap-api-jdmYT-Bx.js.map
