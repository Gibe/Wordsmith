import type { Editor } from "@umbraco-cms/backoffice/tiptap";
import { UmbTiptapToolbarElementApiBase } from "@umbraco-cms/backoffice/tiptap";
import { runGrammarCheck } from "./grammar-checker.tiptap-runner.js";

export default class GrammarCheckerTiptapToolbarApi extends UmbTiptapToolbarElementApiBase {
  override async execute(editor?: Editor) {
    await runGrammarCheck(editor);
  }

  override isActive(): boolean {
    return false;
  }

  override isDisabled(editor?: Editor): boolean {
    return !editor || !editor.isEditable;
  }
}
