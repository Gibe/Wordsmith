import type { Editor } from "@umbraco-cms/backoffice/tiptap";
import type { GrammarIssue, EditorGrammarCheckResult } from "../services/grammar-checker.types.js";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { Plugin, PluginKey } from "@tiptap/pm/state";

export type GrammarEditorStatus = "idle" | "checking" | "success" | "error";

export interface MappedGrammarIssue extends GrammarIssue {
  id: string;
  from: number;
  to: number;
}

export interface GrammarEditorStorage {
  status: GrammarEditorStatus;
  error?: string;
  warnings: Array<string>;
  issues: Array<MappedGrammarIssue>;
  checkedTextLength: number;
}

interface TextSegment {
  start: number;
  end: number;
  from: number;
  to: number;
}

interface GrammarPluginMeta {
  type: "set" | "clear" | "refresh";
  decorations?: Array<Decoration>;
}

const storageAlias = "wordsmithGrammarChecker";
export const grammarPluginKey = new PluginKey<DecorationSet>(storageAlias);

export function createGrammarPlugin() {
  return new Plugin<DecorationSet>({
    key: grammarPluginKey,
    state: {
      init: () => DecorationSet.empty,
      apply(transaction, decorationSet, _oldState, newState) {
        const meta = transaction.getMeta(grammarPluginKey) as GrammarPluginMeta | undefined;

        if (meta?.type === "set") {
          return DecorationSet.create(newState.doc, meta.decorations ?? []);
        }

        if (meta?.type === "clear") {
          return DecorationSet.empty;
        }

        if (transaction.docChanged) {
          return decorationSet.map(transaction.mapping, transaction.doc);
        }

        return decorationSet;
      },
    },
    props: {
      decorations(state) {
        return grammarPluginKey.getState(state) ?? DecorationSet.empty;
      },
    },
  });
}

export function ensureGrammarStorage(editor: Editor): GrammarEditorStorage {
  const editorStorage = editor.storage as unknown as Record<string, GrammarEditorStorage | undefined>;
  if (!editorStorage[storageAlias]) {
    editorStorage[storageAlias] = createEmptyStorage();
  }

  return editorStorage[storageAlias]!;
}

export function createEmptyStorage(): GrammarEditorStorage {
  return {
    status: "idle",
    error: undefined,
    warnings: [],
    issues: [],
    checkedTextLength: 0,
  };
}

export function extractEditorText(editor: Editor): string {
  return buildTextSegments(editor).text;
}

export function setGrammarChecking(editor: Editor) {
  const storage = ensureGrammarStorage(editor);
  storage.status = "checking";
  storage.error = undefined;
  storage.warnings = [];
  triggerGrammarRefresh(editor);
}

export function setGrammarError(editor: Editor, message: string) {
  const storage = ensureGrammarStorage(editor);
  storage.status = "error";
  storage.error = message;
  storage.warnings = [];
  storage.issues = [];
  storage.checkedTextLength = 0;
  dispatchPluginMeta(editor, { type: "clear" });
}

export function clearGrammarIssues(editor: Editor) {
  const storage = ensureGrammarStorage(editor);
  storage.status = "idle";
  storage.error = undefined;
  storage.warnings = [];
  storage.issues = [];
  storage.checkedTextLength = 0;
  dispatchPluginMeta(editor, { type: "clear" });
}

export function applyGrammarResult(editor: Editor, result: EditorGrammarCheckResult) {
  const mappedIssues = mapIssuesToEditor(result.issues, editor);
  const storage = ensureGrammarStorage(editor);
  storage.status = "success";
  storage.error = undefined;
  storage.warnings = result.warnings;
  storage.issues = mappedIssues;
  storage.checkedTextLength = result.checkedTextLength;

  const decorations = mappedIssues.map((issue) =>
    Decoration.inline(issue.from, issue.to, {
      // Two class hooks: `--<issueType>` (grammar/spelling/style/other, kept for
      // backwards-compatible styling) and `--source-<source>` (Spelling vs
      // Grammar, the new distinction added for the LLM+Hunspell split) so the
      // stylesheet can give spelling vs grammar issues visually distinct
      // underlines (red squiggly vs blue/orange), similar to Word/Google Docs.
      class: `umb-grammar-issue umb-grammar-issue--${issue.issueType} umb-grammar-issue--source-${issue.source.toLowerCase()}`,
      title: issue.message,
      "data-grammar-issue-id": issue.id,
    }),
  );

  dispatchPluginMeta(editor, { type: "set", decorations });
}

export function getSelectedIssue(editor?: Editor): MappedGrammarIssue | undefined {
  if (!editor) {
    return undefined;
  }

  const storage = ensureGrammarStorage(editor);
  if (storage.issues.length === 0) {
    return undefined;
  }

  const { from, to } = editor.state.selection;
  return (
    storage.issues.find((issue) => from <= issue.to && to >= issue.from) ??
    storage.issues[0]
  );
}

export function applySelectedSuggestion(editor?: Editor): boolean {
  if (!editor) {
    return false;
  }

  const issue = getSelectedIssue(editor);
  const suggestion = issue?.suggestions[0];
  if (!issue || !suggestion) {
    return false;
  }

  const transaction = editor.state.tr.insertText(suggestion, issue.from, issue.to);
  editor.view.dispatch(transaction);
  return true;
}

export function mapIssuesToEditor(issues: Array<GrammarIssue>, editor: Editor): Array<MappedGrammarIssue> {
  const { segments } = buildTextSegments(editor);

  return issues.flatMap((issue, index) => {
    const from = mapOffsetToPosition(issue.offset, segments);
    const to = mapOffsetToPosition(issue.offset + issue.length, segments);

    if (from === undefined || to === undefined || from >= to) {
      return [];
    }

    return [{
      ...issue,
      id: `issue-${index}-${issue.offset}-${issue.length}`,
      from,
      to,
    }];
  });
}

function buildTextSegments(editor: Editor): { text: string; segments: Array<TextSegment> } {
  let text = "";
  const segments: Array<TextSegment> = [];

  editor.state.doc.descendants((node: { isBlock: boolean; isText: boolean; text?: string | null }, position: number) => {
    if (node.isBlock && text.length > 0 && !text.endsWith("\n")) {
      text += "\n";
    }

    if (!node.isText || !node.text) {
      return;
    }

    const start = text.length;
    text += node.text;
    segments.push({
      start,
      end: text.length,
      from: position,
      to: position + node.text.length,
    });
  });

  return { text, segments };
}

function mapOffsetToPosition(offset: number, segments: Array<TextSegment>): number | undefined {
  if (offset < 0) {
    return undefined;
  }

  for (const segment of segments) {
    if (offset < segment.start) {
      return undefined;
    }

    if (offset <= segment.end) {
      return segment.from + Math.min(offset - segment.start, segment.to - segment.from);
    }
  }

  const lastSegment = segments.length > 0 ? segments[segments.length - 1] : undefined;
  if (!lastSegment) {
    return undefined;
  }

  if (offset === lastSegment.end) {
    return lastSegment.to;
  }

  return undefined;
}

function triggerGrammarRefresh(editor: Editor) {
  dispatchPluginMeta(editor, { type: "refresh" });
}

function dispatchPluginMeta(editor: Editor, meta: GrammarPluginMeta) {
  editor.view.dispatch(editor.state.tr.setMeta(grammarPluginKey, meta));
}
