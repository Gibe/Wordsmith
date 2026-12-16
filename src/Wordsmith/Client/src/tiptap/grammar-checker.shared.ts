import type { Editor } from "@umbraco-cms/backoffice/tiptap";
import type { GrammarIssue, EditorGrammarCheckResult } from "../services/grammar-checker.types.js";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { Plugin, PluginKey, type Transaction } from "@tiptap/pm/state";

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
  type: "set" | "clear" | "refresh" | "remove";
  decorations?: Array<Decoration>;
  /** For `remove`: the issue ids whose underlines should go. */
  ids?: Array<string>;
}

interface IssueDecorationSpec {
  issueId: string;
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

        let current = decorationSet;
        if (transaction.docChanged) {
          current = decorationSet.map(transaction.mapping, transaction.doc);

          // An underline is a verdict on the text as it was when it was checked. Once the author edits
          // that text the verdict is out of date - they may well have fixed it - so drop it rather than
          // leave a mark on a word that is now right. A fresh check puts back whatever is still wrong.
          current = current.remove(findDecorationsTouchedByEdit(current, transaction));
        }

        if (meta?.type === "remove" && meta.ids?.length) {
          const ids = new Set(meta.ids);
          return current.remove(
            current.find(undefined, undefined, (spec: IssueDecorationSpec) => ids.has(spec.issueId)),
          );
        }

        return current;
      },
    },
    props: {
      decorations(state) {
        return grammarPluginKey.getState(state) ?? DecorationSet.empty;
      },
    },
  });
}

const wordCharacter = /[\p{L}\p{N}]/u;

/**
 * The underlines whose word an edit changed. That is any change inside or across the word, and also
 * a change at its edge that alters what the word is: deleting its first or last letter, deleting the
 * space that joined it to a neighbour, or typing a letter straight onto it. Typing a space or
 * punctuation beside a word leaves it as it was.
 */
function findDecorationsTouchedByEdit(decorations: DecorationSet, transaction: Transaction): Array<Decoration> {
  const touched = new Set<Decoration>();

  transaction.mapping.maps.forEach((stepMap, index) => {
    const laterSteps = transaction.mapping.slice(index + 1);

    stepMap.forEach((oldStart: number, oldEnd: number, newStart: number, newEnd: number) => {
      // Ranges are in the document as it was after this step: bring them to the final document, which
      // is what the (already mapped) decorations are in.
      const from = laterSteps.map(newStart, -1);
      const to = laterSteps.map(newEnd, 1);

      // A deletion has no width in the new document, so it can't be told from an insertion by its
      // range alone: the step's old range says whether anything was removed.
      const removedContent = oldEnd > oldStart;
      const inserted = to > from ? transaction.doc.textBetween(from, to) : "";

      // `find` includes decorations that merely touch the range, so edges are covered too.
      for (const decoration of decorations.find(from, to)) {
        if (editChangesWord(decoration, from, to, removedContent, inserted)) {
          touched.add(decoration);
        }
      }
    });
  });

  return [...touched];
}

function editChangesWord(decoration: Decoration, from: number, to: number, removedContent: boolean, inserted: string): boolean {
  const insideTheWord = decoration.from < from && to < decoration.to;
  const overlapsTheWord = to > from && decoration.from < to && decoration.to > from;
  if (insideTheWord || overlapsTheWord) {
    return true;
  }

  // The edit sits against the word's edge. Removing text there cuts the word or joins it to its
  // neighbour (a stray punctuation mark going too just costs a harmless re-check).
  if (removedContent) {
    return true;
  }

  // Typing there only matters if it adds to the word: a letter or digit does, a space or punctuation doesn't.
  if (decoration.to === from) {
    return wordCharacter.test(inserted.charAt(0));
  }

  if (decoration.from === to) {
    return wordCharacter.test(inserted.charAt(inserted.length - 1));
  }

  return false;
}

/**
 * Forgets the stored issues whose underline an edit has removed, so the status bar's count and the
 * hover popover agree with what is actually underlined. Call after the document changes.
 */
export function pruneEditedIssues(editor: Editor) {
  const storage = ensureGrammarStorage(editor);

  // This runs after every edit, so read the surviving underlines once and check issues against that,
  // rather than searching all the underlines again for each issue.
  const underlined = new Set(
    (grammarPluginKey.getState(editor.state)?.find() ?? []).map((decoration) => (decoration.spec as IssueDecorationSpec).issueId),
  );
  const remaining = storage.issues.filter((issue) => underlined.has(issue.id));

  if (remaining.length !== storage.issues.length) {
    storage.issues = remaining;
    // Nudge the status bar, which reads the storage on every transaction.
    triggerGrammarRefresh(editor);
  }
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
      // `--<issueType>` (spelling/grammar/style/other) drives the underline style, so spelling
      // and grammar look different, similar to Word/Google Docs. `--source-<source>` ("hunspell"
      // or "umbraco-ai") is there for anyone who wants to style by engine instead.
      class: `umb-grammar-issue umb-grammar-issue--${issue.issueType} umb-grammar-issue--source-${issue.source.toLowerCase().replace(".", "-")}`,
      "data-grammar-issue-id": issue.id,
    }, { issueId: issue.id } satisfies IssueDecorationSpec),
  );

  dispatchPluginMeta(editor, { type: "set", decorations });
}

export function getIssueById(editor: Editor, id: string): MappedGrammarIssue | undefined {
  return ensureGrammarStorage(editor).issues.find((issue) => issue.id === id);
}

/**
 * Where an issue's underline is *now*. The positions stored on the issue are from when the check
 * ran and go stale as the author edits; the decoration is kept in step with the document.
 */
export function getIssueRange(editor: Editor, id: string): { from: number; to: number } | undefined {
  const decoration = grammarPluginKey
    .getState(editor.state)
    ?.find(undefined, undefined, (spec: IssueDecorationSpec) => spec.issueId === id)[0];

  return decoration ? { from: decoration.from, to: decoration.to } : undefined;
}

/**
 * Replaces an underlined issue with one of its suggestions and drops its underline, without
 * re-running the check (which would be another call to the AI provider for one fixed word).
 */
export function applyIssueSuggestion(editor: Editor, id: string, suggestion: string): boolean {
  const range = getIssueRange(editor, id);
  if (!range) {
    return false;
  }

  removeIssuesFromStorage(editor, [id]);
  editor.view.dispatch(
    editor.state.tr
      .insertText(suggestion, range.from, range.to)
      .setMeta(grammarPluginKey, { type: "remove", ids: [id] } satisfies GrammarPluginMeta),
  );
  return true;
}

/** Drops the underlines (and stored issues) matching `predicate`, leaving the text untouched. */
export function dismissIssues(editor: Editor, predicate: (issue: MappedGrammarIssue) => boolean) {
  const ids = ensureGrammarStorage(editor).issues.filter(predicate).map((issue) => issue.id);
  if (ids.length === 0) {
    return;
  }

  removeIssuesFromStorage(editor, ids);
  dispatchPluginMeta(editor, { type: "remove", ids });
}

function removeIssuesFromStorage(editor: Editor, ids: Array<string>) {
  const storage = ensureGrammarStorage(editor);
  storage.issues = storage.issues.filter((issue) => !ids.includes(issue.id));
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
