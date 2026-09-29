import type { Editor } from "@umbraco-cms/backoffice/tiptap";
import { checkEditorGrammar } from "../services/editor-grammar-checker.client.js";
import {
  applyGrammarResult,
  clearGrammarIssues,
  extractEditorText,
  setGrammarChecking,
  setGrammarError,
} from "./grammar-checker.shared.js";

export async function runGrammarCheck(editor?: Editor, propertyAlias = "richTextEditor") {
  if (!editor) {
    return;
  }

  const text = extractEditorText(editor);
  if (!text.trim()) {
    clearGrammarIssues(editor);
    return;
  }

  try {
    setGrammarChecking(editor);
    const result = await checkEditorGrammar({
      propertyAlias,
      html: editor.getHTML(),
      text,
    });
    applyGrammarResult(editor, result);
  } catch (error) {
    setGrammarError(
      editor,
      error instanceof Error ? error.message : "The editor grammar check failed.",
    );
  }
}
