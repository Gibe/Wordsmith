// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  applyFixesToValues,
  changedValues,
  describePropertyPath,
  findOccurrences,
  parsePropertyPath,
  type DocumentValue,
  type FixRequest,
} from "./fix-locator.js";

function fix(id: string, propertyPath: string, originalText: string, suggestion: string, occurrenceIndex?: number | null): FixRequest {
  return { id, propertyPath, originalText, suggestion, occurrenceIndex };
}

const emptyBlocks = { layout: {}, contentData: [], settingsData: [], expose: [] };

function richText(markup: string, blocks: unknown = emptyBlocks) {
  return { markup, blocks };
}

function entry(alias: string, value: unknown, extra: Partial<DocumentValue> = {}): DocumentValue {
  return { alias, culture: null, segment: null, value, editorAlias: "Umbraco.Test", ...extra };
}

function block(key: string, ...values: Array<DocumentValue>) {
  return { key, contentTypeKey: "ct", values };
}

function valueOf(result: { values: Array<DocumentValue> }, alias: string) {
  return result.values.find((v) => v.alias === alias)?.value;
}

describe("parsePropertyPath", () => {
  it("parses a plain alias", () => {
    expect(parsePropertyPath("bodyText")).toEqual({ alias: "bodyText", steps: [] });
  });

  it("parses block steps, including nested ones", () => {
    expect(parsePropertyPath("blocks > block[0] > heading > block[12] > caption")).toEqual({
      alias: "blocks",
      steps: [
        { blockIndex: 0, alias: "heading" },
        { blockIndex: 12, alias: "caption" },
      ],
    });
  });

  it.each(["", "blocks > block[0]", "blocks > heading > x", "blocks > block[x] > heading", " > block[0] > a"])(
    "rejects %j",
    (path) => {
      expect(parsePropertyPath(path)).toBeUndefined();
    },
  );
});

describe("describePropertyPath", () => {
  it("shows block numbers from 1", () => {
    expect(describePropertyPath("blocks > block[0] > heading")).toBe("blocks, block 1, heading");
    expect(describePropertyPath("bodyText")).toBe("bodyText");
  });
});

describe("findOccurrences", () => {
  it("finds overlapping occurrences, as the scan counts them", () => {
    expect(findOccurrences("aaaa", "aa")).toEqual([0, 1, 2]);
    expect(findOccurrences("it is what it is", "is")).toEqual([3, 14]);
  });

  it("finds nothing for an empty needle", () => {
    expect(findOccurrences("abc", "")).toEqual([]);
  });
});

describe("plain text fields", () => {
  it("replaces the flagged word and leaves the input alone", () => {
    const input = [entry("title", "Welcome to our compnay.")];
    const snapshot = JSON.parse(JSON.stringify(input));

    const result = applyFixesToValues(input, [fix("a", "title", "compnay", "company", 0)]);

    expect(valueOf(result, "title")).toBe("Welcome to our company.");
    expect(result.applied).toEqual(["a"]);
    expect(result.failed).toEqual([]);
    expect(input).toEqual(snapshot);
  });

  it("reports what changed as before and after text", () => {
    const result = applyFixesToValues([entry("title", "Welcome to our compnay.")], [fix("a", "title", "compnay", "company", 0)]);

    expect(result.changes).toEqual([
      { propertyPath: "title", before: "Welcome to our compnay.", after: "Welcome to our company.", fixIds: ["a"] },
    ]);
  });

  it("changes only the occurrence the fix is for", () => {
    const text = "it is what it is";

    const second = applyFixesToValues([entry("t", text)], [fix("a", "t", "is", "was", 1)]);
    expect(valueOf(second, "t")).toBe("it is what it was");

    const first = applyFixesToValues([entry("t", text)], [fix("a", "t", "is", "was", 0)]);
    expect(valueOf(first, "t")).toBe("it was what it is");
  });

  it("applies several fixes to one field, whatever order they come in", () => {
    const fixes = [fix("b", "t", "teh", "the", 1), fix("a", "t", "teh", "the", 0)];

    const result = applyFixesToValues([entry("t", "teh cat and teh dog")], fixes);

    expect(valueOf(result, "t")).toBe("the cat and the dog");
    expect(result.applied.sort()).toEqual(["a", "b"]);
  });

  it("keeps positions right when a replacement is a different length", () => {
    const fixes = [fix("a", "t", "alot", "a lot", 0), fix("b", "t", "servcie", "service", 0)];

    const result = applyFixesToValues([entry("t", "alot of servcie")], fixes);

    expect(valueOf(result, "t")).toBe("a lot of service");
  });

  it("applies an older report's fix only when the text is unique", () => {
    const unique = applyFixesToValues([entry("t", "a compnay")], [fix("a", "t", "compnay", "company")]);
    expect(unique.applied).toEqual(["a"]);

    const repeated = applyFixesToValues([entry("t", "teh cat, teh dog")], [fix("a", "t", "teh", "the")]);
    expect(repeated.applied).toEqual([]);
    expect(repeated.failed[0].reason).toBe("ambiguous");
    expect(valueOf(repeated, "t")).toBe("teh cat, teh dog");
  });

  it("refuses a fix whose text is no longer there", () => {
    const result = applyFixesToValues([entry("t", "Already fixed company.")], [fix("a", "t", "compnay", "company", 0)]);

    expect(result.applied).toEqual([]);
    expect(result.failed).toEqual([
      expect.objectContaining({ id: "a", reason: "text-not-found", message: expect.stringContaining("compnay") }),
    ]);
    expect(result.changes).toEqual([]);
  });

  it("refuses an occurrence that doesn't exist", () => {
    const result = applyFixesToValues([entry("t", "one teh only")], [fix("a", "t", "teh", "the", 3)]);

    expect(result.failed[0].reason).toBe("text-not-found");
  });

  it("refuses overlapping fixes, keeping the earlier one", () => {
    const fixes = [fix("a", "t", "team is", "team are", 0), fix("b", "t", "is dedicated", "are dedicated", 0)];

    const result = applyFixesToValues([entry("t", "my team is dedicated")], fixes);

    expect(result.applied).toEqual(["a"]);
    expect(result.failed).toEqual([expect.objectContaining({ id: "b", reason: "overlap" })]);
    expect(valueOf(result, "t")).toBe("my team are dedicated");
  });

  it("changes nothing for a suggestion that doesn't need applying", () => {
    const result = applyFixesToValues([entry("t", "all good")], []);

    expect(result.changes).toEqual([]);
    expect(result.applied).toEqual([]);
  });
});

describe("runs of whitespace", () => {
  // The scan collapses runs of whitespace to one space before counting occurrences, so the Nth
  // occurrence has to be counted the same way or the wrong one is changed.
  it("counts occurrences as the scan does when the first has a double space", () => {
    const text = "This  is wrong. This is wrong.";

    const result = applyFixesToValues([entry("title", text)], [fix("a", "title", "This is", "That is", 0)]);

    expect(result.applied).toEqual(["a"]);
    expect(valueOf(result, "title")).toBe("That is wrong. This is wrong.");
  });

  it("finds the later occurrence by its scan index when the earlier one has extra whitespace", () => {
    const text = "This 	 is wrong. This is wrong.";

    const result = applyFixesToValues([entry("title", text)], [fix("a", "title", "This is", "That is", 1)]);

    expect(valueOf(result, "title")).toBe("This 	 is wrong. That is wrong.");
  });

  it("replaces the whole run of whitespace inside the flagged text", () => {
    const result = applyFixesToValues([entry("title", "the  compnay here")], [fix("a", "title", "the compnay", "the company", 0)]);

    expect(valueOf(result, "title")).toBe("the company here");
  });

  it("counts the same way in markup, including line breaks and non-breaking spaces", () => {
    const html = "<p>This\n&nbsp;is wrong.</p><p>This is wrong.</p>";

    const result = applyFixesToValues([entry("body", richText(html))], [fix("a", "body", "This is", "That is", 0)]);

    expect((valueOf(result, "body") as { markup: string }).markup).toBe("<p>That is wrong.</p><p>This is wrong.</p>");
  });

  it("still refuses an occurrence that isn't there", () => {
    const result = applyFixesToValues([entry("title", "This  is wrong.")], [fix("a", "title", "This is", "That is", 1)]);

    expect(result.applied).toEqual([]);
    expect(result.failed[0].reason).toBe("text-not-found");
  });
});

describe("text that runs across formatting", () => {
  const markupOf = (result: { values: Array<DocumentValue> }) => (valueOf(result, "body") as { markup: string }).markup;
  const html = "<p>My <strong>team</strong> is dedicated. My team is dedicated.</p>";

  it("counts a phrase that runs across formatting, as the scan does", () => {
    // The scan reads this as "My team is dedicated. My team is dedicated.", so the first "My team" is occurrence 0.
    const result = applyFixesToValues([entry("body", richText(html))], [fix("a", "body", "My team", "Our team", 0)]);

    expect(result.applied).toEqual([]);
    expect(result.failed[0].reason).toBe("spans-formatting");
    expect(markupOf(result)).toBe(html);
  });

  it("changes the right phrase when it is the later occurrence", () => {
    const result = applyFixesToValues([entry("body", richText(html))], [fix("a", "body", "My team", "Our team", 1)]);

    expect(result.applied).toEqual(["a"]);
    expect(markupOf(result)).toBe("<p>My <strong>team</strong> is dedicated. Our team is dedicated.</p>");
  });

  it("refuses a phrase that runs across formatting when an older report doesn't say which occurrence", () => {
    const result = applyFixesToValues(
      [entry("body", richText("<p>The <a href=\"/x\">big</a> compnay.</p>"))],
      [fix("a", "body", "The big compnay", "The big company", null)],
    );

    expect(result.failed[0].reason).toBe("spans-formatting");
  });

  it("counts across paragraphs and other tags the same way", () => {
    const text = "<p>Welcome to</p><p>our home. Welcome to our home.</p>";

    const result = applyFixesToValues([entry("body", richText(text))], [fix("a", "body", "Welcome to our", "Welcome to the", 1)]);

    expect(markupOf(result)).toBe("<p>Welcome to</p><p>our home. Welcome to the home.</p>");
  });

  it("doesn't join text with no tag between it, so a single word is found as before", () => {
    const result = applyFixesToValues([entry("body", richText("<p>teh cat</p><p>teh dog</p>"))], [fix("a", "body", "teh", "the", 1)]);

    expect(markupOf(result)).toBe("<p>teh cat</p><p>the dog</p>");
  });

  it("does not match a word that is split by a tag", () => {
    // The scan puts a space where a tag was, so "tea<b>m</b>" is "tea m" there and "team" isn't found.
    const result = applyFixesToValues([entry("body", richText("<p>tea<b>m</b> is here</p>"))], [fix("a", "body", "team", "squad", 0)]);

    expect(result.failed[0].reason).toBe("text-not-found");
  });

  it("keeps later occurrences right after fixing the later one beside a phrase that spans formatting", () => {
    const text = "<p>My <strong>team</strong> is here. My team is here. My team is here.</p>";

    const result = applyFixesToValues(
      [entry("body", richText(text))],
      [fix("a", "body", "My team", "Our team", 1)],
      [fix("b", "body", "My team", "Our team", 0), fix("c", "body", "My team", "Our team", 2)],
    );

    expect(result.rebased).toContainEqual({ id: "b", occurrenceIndex: 0 });
    expect(result.rebased).toContainEqual({ id: "c", occurrenceIndex: 1 });
  });
});

describe("rebasing the occurrence of issues that are still to be fixed", () => {
  // An issue says "this is the Nth time this text appears". Once a fix has changed the field, that
  // count can be out by one, so the locator hands back the numbers to use from then on.
  const rebased = (result: { rebased: Array<{ id: string; occurrenceIndex: number | null }> }, id: string) =>
    result.rebased.find((entry) => entry.id === id)?.occurrenceIndex;

  it("moves a later occurrence down when an earlier one is fixed", () => {
    const input = [entry("title", "teh cat, teh dog")];

    const result = applyFixesToValues(input, [fix("a", "title", "teh", "the", 0)], [fix("b", "title", "teh", "the", 1)]);

    expect(rebased(result, "b")).toBe(0);

    // ...and it is the number that finds the right place next time.
    const next = applyFixesToValues(result.values, [fix("b", "title", "teh", "the", rebased(result, "b"))]);
    expect(valueOf(next, "title")).toBe("the cat, the dog");
  });

  it("only moves the occurrences that come after the fixed one", () => {
    const result = applyFixesToValues(
      [entry("title", "teh one, teh two, teh three")],
      [fix("a", "title", "teh", "the", 1)],
      [fix("x", "title", "teh", "the", 0), fix("y", "title", "teh", "the", 2)],
    );

    expect(rebased(result, "x")).toBe(0);
    expect(rebased(result, "y")).toBe(1);
  });

  it("counts occurrences a replacement has added", () => {
    // "is" appears in "isle", then twice as a word. Fixing the first word adds another "is" before the last.
    const result = applyFixesToValues(
      [entry("title", "an isle is here is")],
      [fix("a", "title", "is", "is is", 1)],
      [fix("b", "title", "is", "are", 2)],
    );

    expect(valueOf(result, "title")).toBe("an isle is is here is");
    expect(rebased(result, "b")).toBe(3);
  });

  it("works across the pieces of a rich text field", () => {
    const html = "<p>teh cat</p><p>teh dog</p>";

    const result = applyFixesToValues([entry("body", richText(html))], [fix("a", "body", "teh", "the", 0)], [fix("b", "body", "teh", "the", 1)]);

    expect(rebased(result, "b")).toBe(0);
  });

  it("gives up on an issue whose text was part of what changed", () => {
    const result = applyFixesToValues(
      [entry("title", "the compnay here")],
      [fix("a", "title", "the compnay", "the company", 0)],
      [fix("b", "title", "compnay", "company", 0)],
    );

    expect(result.rebased).toContainEqual({ id: "b", occurrenceIndex: null });
  });

  it("rebases a fix that couldn't be applied because it overlapped another", () => {
    const result = applyFixesToValues(
      [entry("title", "the compnay here, compnay")],
      [fix("a", "title", "the compnay", "the company", 0), fix("b", "title", "compnay", "company", 0)],
      [fix("c", "title", "compnay", "company", 1)],
    );

    expect(result.failed.map((failure) => failure.id)).toEqual(["b"]);
    expect(result.rebased).toContainEqual({ id: "b", occurrenceIndex: null });
    expect(rebased(result, "c")).toBe(0);
  });

  it("leaves issues in other fields, and in fields nothing changed in, alone", () => {
    const result = applyFixesToValues(
      [entry("title", "teh cat"), entry("other", "teh dog, teh bird")],
      [fix("a", "title", "teh", "the", 0)],
      [fix("b", "other", "teh", "the", 1)],
    );

    expect(rebased(result, "b")).toBeUndefined();
  });

  it("gives an issue from an older report a number only when its text appears once", () => {
    const result = applyFixesToValues(
      [entry("title", "teh cat, wrongg, odd, odd")],
      [fix("a", "title", "teh", "the", 0)],
      [fix("single", "title", "wrongg", "wrong", null), fix("twice", "title", "odd", "even", null)],
    );

    expect(rebased(result, "single")).toBe(0);
    expect(rebased(result, "twice")).toBeNull();
  });

  it("reports nothing to rebase when no others were given", () => {
    const result = applyFixesToValues([entry("title", "teh cat")], [fix("a", "title", "teh", "the", 0)]);

    expect(result.rebased).toEqual([]);
  });
});

describe("rich text fields", () => {
  const markup = "<p>Welcome to our <strong>compnay</strong> team, we are glad you are here.</p>";

  it("replaces text inside formatting and keeps the markup", () => {
    const result = applyFixesToValues([entry("body", richText(markup))], [fix("a", "body", "compnay", "company", 0)]);

    expect(valueOf(result, "body")).toEqual(richText("<p>Welcome to our <strong>company</strong> team, we are glad you are here.</p>"));
  });

  it("keeps the blocks and everything else in the envelope", () => {
    const blocks = { layout: { x: [{ contentKey: "k" }] }, contentData: [block("k", entry("a", "b"))], settingsData: [], expose: [] };

    const result = applyFixesToValues([entry("body", richText(markup, blocks))], [fix("a", "body", "compnay", "company", 0)]);

    expect((valueOf(result, "body") as { blocks: unknown }).blocks).toEqual(blocks);
  });

  it("works on the readable text of the field for the before/after view", () => {
    const result = applyFixesToValues([entry("body", richText(markup))], [fix("a", "body", "compnay", "company", 0)]);

    expect(result.changes[0].before).toBe("Welcome to our compnay team, we are glad you are here.");
    expect(result.changes[0].after).toBe("Welcome to our company team, we are glad you are here.");
  });

  it("changes the right occurrence across several paragraphs", () => {
    const html = "<p>First teh paragraph.</p><p>Second teh paragraph.</p>";

    const result = applyFixesToValues([entry("body", richText(html))], [fix("a", "body", "teh", "the", 1)]);

    expect((valueOf(result, "body") as { markup: string }).markup).toBe("<p>First teh paragraph.</p><p>Second the paragraph.</p>");
  });

  it("refuses a fix that runs across formatting", () => {
    const html = "<p>My <strong>team</strong> is dedicated.</p>";

    const result = applyFixesToValues([entry("body", richText(html))], [fix("a", "body", "My team", "Our team", 0)]);

    expect(result.applied).toEqual([]);
    expect(result.failed[0].reason).toBe("spans-formatting");
    expect(valueOf(result, "body")).toEqual(richText(html));
  });

  it("matches text with non-breaking spaces, which the scan treats as ordinary spaces", () => {
    const html = "<p>the&nbsp;compnay is here</p>";

    const result = applyFixesToValues([entry("body", richText(html))], [fix("a", "body", "the compnay", "the company", 0)]);

    expect(result.applied).toEqual(["a"]);
    expect((valueOf(result, "body") as { markup: string }).markup).toContain("the company is here");
  });

  it("escapes a suggestion that contains markup characters", () => {
    const result = applyFixesToValues([entry("body", richText("<p>our compnay</p>"))], [fix("a", "body", "compnay", "R&D <team>", 0)]);

    expect((valueOf(result, "body") as { markup: string }).markup).toBe("<p>our R&amp;D &lt;team&gt;</p>");
  });

  it("finds words written as HTML entities", () => {
    const html = "<p>It&rsquo;s our compnay.</p>";

    const result = applyFixesToValues([entry("body", richText(html))], [fix("a", "body", "compnay", "company", 0)]);

    expect((valueOf(result, "body") as { markup: string }).markup).toContain("company");
    expect(result.applied).toEqual(["a"]);
  });

  it("ignores the contents of script and style, as the scan does", () => {
    const html = "<style>.teh{}</style><p>a teh b</p>";

    const result = applyFixesToValues([entry("body", richText(html))], [fix("a", "body", "teh", "the", 0)]);

    expect((valueOf(result, "body") as { markup: string }).markup).toBe("<style>.teh{}</style><p>a the b</p>");
  });

  it("treats a plain HTML string value as markup", () => {
    const result = applyFixesToValues([entry("body", "<p>our <em>compnay</em></p>")], [fix("a", "body", "compnay", "company", 0)]);

    expect(valueOf(result, "body")).toBe("<p>our <em>company</em></p>");
  });

  it("handles a rich text value stored as a JSON string", () => {
    const stored = JSON.stringify(richText("<p>our compnay</p>"));

    const result = applyFixesToValues([entry("body", stored)], [fix("a", "body", "compnay", "company", 0)]);

    expect(typeof valueOf(result, "body")).toBe("string");
    expect(JSON.parse(valueOf(result, "body") as string)).toEqual(richText("<p>our company</p>"));
  });
});

describe("blocks", () => {
  const blockList = (...blocks: Array<ReturnType<typeof block>>) => ({ layout: {}, contentData: blocks, settingsData: [], expose: [] });

  it("fixes a property inside a block list item", () => {
    const value = blockList(block("k0", entry("heading", "Our compnay")), block("k1", entry("heading", "Other")));

    const result = applyFixesToValues([entry("blocks", value)], [fix("a", "blocks > block[0] > heading", "compnay", "company", 0)]);

    const updated = valueOf(result, "blocks") as ReturnType<typeof blockList>;
    expect(updated.contentData[0].values[0].value).toBe("Our company");
    expect(updated.contentData[1].values[0].value).toBe("Other");
  });

  it("fixes the right block when several have the same text", () => {
    const value = blockList(block("k0", entry("heading", "teh start")), block("k1", entry("heading", "teh end")));

    const result = applyFixesToValues([entry("blocks", value)], [fix("a", "blocks > block[1] > heading", "teh", "the", 0)]);

    const updated = valueOf(result, "blocks") as ReturnType<typeof blockList>;
    expect(updated.contentData[0].values[0].value).toBe("teh start");
    expect(updated.contentData[1].values[0].value).toBe("the end");
  });

  it("fixes rich text held in a block, when it is an object", () => {
    const value = blockList(block("k0", entry("richBody", richText("<p>Embedded compnay text.</p>"))));

    const result = applyFixesToValues([entry("blocks", value)], [fix("a", "blocks > block[0] > richBody", "compnay", "company", 0)]);

    const updated = valueOf(result, "blocks") as ReturnType<typeof blockList>;
    expect(updated.contentData[0].values[0].value).toEqual(richText("<p>Embedded company text.</p>"));
  });

  it("fixes rich text held in a block, when it is a JSON string", () => {
    const value = blockList(block("k0", entry("richBody", JSON.stringify(richText("<p>Embedded compnay text.</p>")))));

    const result = applyFixesToValues([entry("blocks", value)], [fix("a", "blocks > block[0] > richBody", "compnay", "company", 0)]);

    const stored = (valueOf(result, "blocks") as ReturnType<typeof blockList>).contentData[0].values[0].value as string;
    expect(typeof stored).toBe("string");
    expect(JSON.parse(stored)).toEqual(richText("<p>Embedded company text.</p>"));
  });

  it("fixes a block nested inside the rich text of a block", () => {
    const inner = { layout: {}, contentData: [block("k2", entry("caption", "A teh caption"))], settingsData: [], expose: [] };
    const value = blockList(block("k0", entry("richBody", richText("<p>Outer text.</p>", inner))));
    const path = "blocks > block[0] > richBody > block[0] > caption";

    const result = applyFixesToValues([entry("blocks", value)], [fix("a", path, "teh", "the", 0)]);

    const outer = (valueOf(result, "blocks") as ReturnType<typeof blockList>).contentData[0].values[0].value as {
      markup: string;
      blocks: typeof inner;
    };
    expect(outer.markup).toBe("<p>Outer text.</p>");
    expect(outer.blocks.contentData[0].values[0].value).toBe("A the caption");
  });

  it("fixes blocks held inside the rich text of the top-level field", () => {
    const inner = { layout: {}, contentData: [block("k2", entry("heading", "A teh heading"))], settingsData: [], expose: [] };

    const result = applyFixesToValues([entry("body", richText("<p>Intro.</p>", inner))], [fix("a", "body > block[0] > heading", "teh", "the", 0)]);

    expect((valueOf(result, "body") as { blocks: typeof inner }).blocks.contentData[0].values[0].value).toBe("A the heading");
  });

  it("fails cleanly when the block or property isn't there", () => {
    const value = blockList(block("k0", entry("heading", "Our compnay")));

    const missingBlock = applyFixesToValues([entry("blocks", value)], [fix("a", "blocks > block[4] > heading", "compnay", "company", 0)]);
    const missingProperty = applyFixesToValues([entry("blocks", value)], [fix("b", "blocks > block[0] > nope", "compnay", "company", 0)]);

    expect(missingBlock.failed[0].reason).toBe("field-not-found");
    expect(missingProperty.failed[0].reason).toBe("field-not-found");
  });
});

describe("what is left alone", () => {
  it("leaves every other value untouched", () => {
    const input: Array<DocumentValue> = [
      entry("title", "Welcome to our compnay."),
      entry("count", 42),
      entry("flags", { a: [1, 2, { b: null }] }),
      entry("empty", null),
      entry("other", "teh text here"),
    ];

    const result = applyFixesToValues(input, [fix("a", "title", "compnay", "company", 0)]);

    expect(result.values.filter((v) => v.alias !== "title")).toEqual(input.filter((v) => v.alias !== "title"));
  });

  it("ignores values for other cultures and segments", () => {
    const input: Array<DocumentValue> = [
      entry("title", "Hej teh", { culture: "da-DK" }),
      entry("title", "Hello teh"),
      entry("title", "Hello teh seg", { segment: "mobile" }),
    ];

    const result = applyFixesToValues(input, [fix("a", "title", "teh", "the", 0)]);

    expect(result.values.map((v) => v.value)).toEqual(["Hej teh", "Hello the", "Hello teh seg"]);
  });

  it("fails when only a culture-specific value exists", () => {
    const result = applyFixesToValues([entry("title", "Hej teh", { culture: "da-DK" })], [fix("a", "title", "teh", "the", 0)]);

    expect(result.failed[0].reason).toBe("field-not-found");
  });

  it("fails for a field that isn't text", () => {
    const result = applyFixesToValues([entry("count", 42)], [fix("a", "count", "4", "5", 0)]);

    expect(result.failed[0].reason).toBe("field-not-found");
  });

  it("fails for a path it can't read", () => {
    const result = applyFixesToValues([entry("title", "teh")], [fix("a", "not a path > x", "teh", "the", 0)]);

    expect(result.failed[0].reason).toBe("field-not-found");
  });
});

describe("changedValues", () => {
  it("returns each changed property once, with its new value", () => {
    const input = [entry("title", "Our compnay"), entry("body", richText("<p>teh cat and teh dog</p>")), entry("other", "teh")];
    const fixes = [
      fix("a", "title", "compnay", "company", 0),
      fix("b", "body", "teh", "the", 0),
      fix("c", "body", "teh", "the", 1),
    ];

    const changed = changedValues(applyFixesToValues(input, fixes));

    expect(changed).toEqual([
      { alias: "title", value: "Our company" },
      { alias: "body", value: richText("<p>the cat and the dog</p>") },
    ]);
  });

  it("returns the property that holds a block when a fix is inside the block", () => {
    const value = { layout: {}, contentData: [block("k0", entry("heading", "Our compnay"))], settingsData: [], expose: [] };

    const changed = changedValues(applyFixesToValues([entry("blocks", value)], [fix("a", "blocks > block[0] > heading", "compnay", "company", 0)]));

    expect(changed.map((c) => c.alias)).toEqual(["blocks"]);
    expect((changed[0].value as { contentData: Array<{ values: Array<{ value: unknown }> }> }).contentData[0].values[0].value).toBe("Our company");
  });

  it("returns nothing when no fix applied", () => {
    expect(changedValues(applyFixesToValues([entry("title", "all fine")], [fix("a", "title", "compnay", "company", 0)]))).toEqual([]);
  });

  it("returns the invariant value, not a culture-specific one with the same alias", () => {
    const input = [entry("title", "Hej teh", { culture: "da-DK" }), entry("title", "Hello teh")];

    const changed = changedValues(applyFixesToValues(input, [fix("a", "title", "teh", "the", 0)]));

    expect(changed).toEqual([{ alias: "title", value: "Hello the" }]);
  });
});
