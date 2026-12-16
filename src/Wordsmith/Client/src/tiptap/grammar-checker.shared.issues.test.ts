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
  pruneEditedIssues,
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

describe("editing underlined text", () => {
  // "Welcome to our compnay servcie": "compnay" spans document positions 16-23, "servcie" 24-31.
  const text = "Welcome to our compnay servcie";

  function checked() {
    const editor = createEditor(text);
    const [compnay, servcie] = check(editor, issue(15, 7, "compnay"), issue(23, 7, "servcie"));
    return { editor, compnay, servcie };
  }

  function wordUnder(editor: ReturnType<typeof createEditor>, id: string) {
    const range = getIssueRange(editor, id);
    return range ? editor.state.doc.textBetween(range.from, range.to) : undefined;
  }

  it("drops the underline when the author types inside the word, and keeps the others", () => {
    const { editor, compnay, servcie } = checked();

    editor.view.dispatch(editor.state.tr.insertText("o", 19));

    expect(getIssueRange(editor, compnay.id)).toBeUndefined();
    expect(wordUnder(editor, servcie.id)).toBe("servcie");
  });

  it("drops the underline when the whole word is replaced", () => {
    const { editor, compnay, servcie } = checked();

    editor.view.dispatch(editor.state.tr.insertText("company", 16, 23));

    expect(getIssueRange(editor, compnay.id)).toBeUndefined();
    expect(editor.state.doc.textContent).toBe("Welcome to our company servcie");
    expect(wordUnder(editor, servcie.id)).toBe("servcie");
  });

  it("drops the underline when a letter inside the word is deleted", () => {
    const { editor, compnay } = checked();

    editor.view.dispatch(editor.state.tr.delete(18, 19));

    expect(getIssueRange(editor, compnay.id)).toBeUndefined();
  });

  it("leaves the underline when the author types just after the word", () => {
    const { editor, compnay } = checked();

    editor.view.dispatch(editor.state.tr.insertText("!", 23));

    expect(wordUnder(editor, compnay.id)).toBe("compnay");
  });

  it("leaves the underline when the author types punctuation just before the word", () => {
    const { editor, servcie } = checked();

    editor.view.dispatch(editor.state.tr.insertText("(", 24));

    expect(wordUnder(editor, servcie.id)).toBe("servcie");
  });

  it("drops the underline when a letter is typed straight onto the end of the word", () => {
    const { editor, compnay } = checked();

    editor.view.dispatch(editor.state.tr.insertText("x", 23));

    expect(getIssueRange(editor, compnay.id)).toBeUndefined();
  });

  it("drops the underline when a letter is typed straight onto the start of the word", () => {
    const { editor, servcie } = checked();

    editor.view.dispatch(editor.state.tr.insertText("x", 24));

    expect(getIssueRange(editor, servcie.id)).toBeUndefined();
  });

  it("drops the underline when the last letter of the word is deleted", () => {
    const { editor, compnay, servcie } = checked();

    editor.view.dispatch(editor.state.tr.delete(22, 23));

    expect(getIssueRange(editor, compnay.id)).toBeUndefined();
    expect(wordUnder(editor, servcie.id)).toBe("servcie");
  });

  it("drops the underline when the first letter of the word is deleted", () => {
    const { editor, compnay, servcie } = checked();

    editor.view.dispatch(editor.state.tr.delete(16, 17));

    expect(getIssueRange(editor, compnay.id)).toBeUndefined();
    expect(wordUnder(editor, servcie.id)).toBe("servcie");
  });

  it("drops both underlines when deleting the space between two flagged words joins them", () => {
    const { editor, compnay, servcie } = checked();

    editor.view.dispatch(editor.state.tr.delete(23, 24));

    expect(getIssueRange(editor, compnay.id)).toBeUndefined();
    expect(getIssueRange(editor, servcie.id)).toBeUndefined();
  });

  it("forgets the stored issue when only the last letter was deleted", () => {
    const { editor, servcie } = checked();
    const storage = () => (editor.storage as unknown as Record<string, { issues: Array<{ id: string }> }>).wordsmithGrammarChecker;

    editor.view.dispatch(editor.state.tr.delete(22, 23));
    pruneEditedIssues(editor);

    expect(storage().issues.map((i) => i.id)).toEqual([servcie.id]);
  });

  it("keeps underlines on their words when text is added earlier in the field", () => {
    const { editor, compnay, servcie } = checked();

    editor.view.dispatch(editor.state.tr.insertText("Hello there. ", 1));

    expect(wordUnder(editor, compnay.id)).toBe("compnay");
    expect(wordUnder(editor, servcie.id)).toBe("servcie");
  });

  it("forgets the stored issue along with its underline", () => {
    const { editor, compnay, servcie } = checked();
    const storage = () => (editor.storage as unknown as Record<string, { issues: Array<{ id: string }> }>).wordsmithGrammarChecker;

    editor.view.dispatch(editor.state.tr.insertText("o", 19));
    pruneEditedIssues(editor);

    expect(storage().issues.map((i) => i.id)).toEqual([servcie.id]);
    expect(storage().issues.some((i) => i.id === compnay.id)).toBe(false);
  });

  it("leaves everything alone when no underlined text was edited", () => {
    const { editor } = checked();

    editor.view.dispatch(editor.state.tr.insertText("Hello. ", 1));
    pruneEditedIssues(editor);

    expect(decorationCount(editor)).toBe(2);
  });
});
