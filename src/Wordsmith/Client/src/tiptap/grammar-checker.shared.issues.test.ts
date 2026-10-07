import { describe, expect, it } from "vitest";
import { Schema } from "@tiptap/pm/model";
import { EditorState, type Transaction } from "@tiptap/pm/state";
import type { Editor } from "@umbraco-cms/backoffice/tiptap";
import type { EditorGrammarCheckResult, GrammarIssue } from "../services/grammar-checker.types.js";
import {
  applyGrammarResult,
  applyIssueSuggestion,
  createGrammarPlugin,
  dismissIssues,
  getIssueRange,
  grammarPluginKey,
} from "./grammar-checker.shared.js";

const schema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { group: "block", content: "inline*" },
    text: { group: "inline" },
  },
});

function createEditor(text: string): Editor {
  let state = EditorState.create({
    doc: schema.node("doc", null, [schema.node("paragraph", null, [schema.text(text)])]),
    plugins: [createGrammarPlugin()],
  });

  // Just enough of Tiptap's Editor for the helpers under test: live state, storage and dispatch.
  const editor = {
    storage: {},
    get state() {
      return state;
    },
    view: {
      dispatch(transaction: Transaction) {
        state = state.apply(transaction);
      },
    },
  };
  return editor as unknown as Editor;
}

function issue(offset: number, length: number, text: string, overrides: Partial<GrammarIssue> = {}): GrammarIssue {
  return {
    propertyAlias: "body",
    issueType: "spelling",
    source: "Hunspell",
    message: "Possible spelling issue",
    originalText: text,
    suggestions: [],
    offset,
    length,
    ...overrides,
  };
}

function check(editor: Editor, ...issues: Array<GrammarIssue>) {
  const result: EditorGrammarCheckResult = { propertyAlias: "body", issues, warnings: [], checkedTextLength: 0 };
  applyGrammarResult(editor, result);
  return (editor.storage as unknown as Record<string, { issues: Array<{ id: string; from: number; to: number }> }>)
    .wordsmithGrammarChecker.issues;
}

function decorationCount(editor: Editor) {
  return grammarPluginKey.getState(editor.state)?.find().length ?? 0;
}

describe("applyIssueSuggestion", () => {
  it("replaces the underlined word, removes only its underline, and keeps the others", () => {
    const editor = createEditor("Welcome to our compnay servcie");
    const [compnay, servcie] = check(editor, issue(15, 7, "compnay"), issue(23, 7, "servcie"));

    expect(applyIssueSuggestion(editor, compnay.id, "company")).toBe(true);

    expect(editor.state.doc.textContent).toBe("Welcome to our company servcie");
    expect(getIssueRange(editor, compnay.id)).toBeUndefined();
    expect(decorationCount(editor)).toBe(1);
    expect(getIssueRange(editor, servcie.id)).toBeDefined();
  });

  it("keeps later underlines on their words when the replacement changes the length", () => {
    const editor = createEditor("Welcome to our compnay servcie");
    const [compnay, servcie] = check(editor, issue(15, 7, "compnay"), issue(23, 7, "servcie"));

    applyIssueSuggestion(editor, compnay.id, "organisation");

    const range = getIssueRange(editor, servcie.id)!;
    expect(editor.state.doc.textBetween(range.from, range.to)).toBe("servcie");
  });

  it("returns false for an issue that no longer has an underline", () => {
    const editor = createEditor("Hello wrold");

    expect(applyIssueSuggestion(editor, "issue-missing", "world")).toBe(false);
  });
});

describe("dismissIssues", () => {
  it("removes matching underlines without touching the text", () => {
    const editor = createEditor("Gibe and teh Gibe");
    check(editor, issue(0, 4, "Gibe"), issue(9, 3, "teh"), issue(13, 4, "Gibe"));

    dismissIssues(editor, (candidate) => candidate.originalText === "Gibe");

    expect(editor.state.doc.textContent).toBe("Gibe and teh Gibe");
    expect(decorationCount(editor)).toBe(1);
  });

  it("does nothing when nothing matches", () => {
    const editor = createEditor("Hello wrold");
    check(editor, issue(6, 5, "wrold"));

    dismissIssues(editor, () => false);

    expect(decorationCount(editor)).toBe(1);
  });
});
