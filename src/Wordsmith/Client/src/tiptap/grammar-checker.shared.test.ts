import { describe, expect, it } from "vitest";
import { Schema } from "@tiptap/pm/model";
import type { Editor } from "@umbraco-cms/backoffice/tiptap";
import type { GrammarIssue } from "../services/grammar-checker.types.js";
import { extractEditorText, mapIssuesToEditor } from "./grammar-checker.shared.js";

const schema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { group: "block", content: "inline*" },
    text: { group: "inline" },
  },
  marks: { bold: {} },
});

type Para = Array<string | { text: string; bold: true }>;

function editorFor(...paragraphs: Array<Para>): Editor {
  const doc = schema.node(
    "doc",
    null,
    paragraphs.map((runs) =>
      schema.node(
        "paragraph",
        null,
        runs.map((run) =>
          typeof run === "string" ? schema.text(run) : schema.text(run.text, [schema.marks.bold.create()]),
        ),
      ),
    ),
  );

  return { state: { doc } } as unknown as Editor;
}

function issue(offset: number, length: number): GrammarIssue {
  return {
    propertyAlias: "body",
    issueType: "spelling",
    source: "Hunspell",
    message: "test",
    originalText: "",
    suggestions: [],
    offset,
    length,
  };
}

describe("extractEditorText", () => {
  it("joins block nodes with a newline", () => {
    expect(extractEditorText(editorFor(["Hello wrold"], ["Second para"]))).toBe("Hello wrold\nSecond para");
  });

  it("concatenates marked runs without separators", () => {
    expect(extractEditorText(editorFor(["Hello ", { text: "big", bold: true }, " world"]))).toBe("Hello big world");
  });
});

describe("mapIssuesToEditor", () => {
  it("maps an offset in the first paragraph to document positions", () => {
    // Text starts at position 1 (inside the first paragraph).
    const [mapped] = mapIssuesToEditor([issue(6, 5)], editorFor(["Hello wrold"]));
    expect(mapped).toMatchObject({ from: 7, to: 12 });
  });

  it("accounts for paragraph boundaries and the synthetic newline", () => {
    // Para 1 spans 0-13 (11 chars + open/close tokens), so para 2 text starts at 14.
    // Text offset 12 is the first char after the "\n".
    const [mapped] = mapIssuesToEditor([issue(12, 6)], editorFor(["Hello wrold"], ["Second para"]));
    expect(mapped).toMatchObject({ from: 14, to: 20 });
  });

  it("maps an issue spanning several marked text nodes", () => {
    const [mapped] = mapIssuesToEditor([issue(4, 6)], editorFor(["Hello ", { text: "big", bold: true }, " world"]));
    expect(mapped).toMatchObject({ from: 5, to: 11 });
  });

  it("maps an issue ending exactly at the end of the text", () => {
    const [mapped] = mapIssuesToEditor([issue(6, 5)], editorFor(["Hello world"]));
    expect(mapped).toMatchObject({ from: 7, to: 12 });
  });

  it("drops issues with negative offsets, out-of-range offsets, or zero length", () => {
    const editor = editorFor(["Hello world"]);
    expect(mapIssuesToEditor([issue(-1, 3), issue(50, 3), issue(2, 0), issue(8, 10)], editor)).toEqual([]);
  });

  it("returns nothing for an empty document", () => {
    expect(mapIssuesToEditor([issue(0, 3)], editorFor([]))).toEqual([]);
  });

  it("assigns ids and preserves issue fields", () => {
    const [mapped] = mapIssuesToEditor([issue(6, 5)], editorFor(["Hello wrold"]));
    expect(mapped.id).toBe("issue-0-6-5");
    expect(mapped.source).toBe("Hunspell");
  });
});
