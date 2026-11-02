import { describe, expect, it } from "vitest";
import { afterParts, beforeParts, diffWords, trimContext } from "./text-diff.js";

const join = (parts: Array<{ text: string }>) => parts.map((part) => part.text).join("");

describe("diffWords", () => {
  it("marks a replaced word as deleted then inserted", () => {
    expect(diffWords("Welcome to our compnay today", "Welcome to our company today")).toEqual([
      { type: "same", text: "Welcome to our " },
      { type: "del", text: "compnay" },
      { type: "ins", text: "company" },
      { type: "same", text: " today" },
    ]);
  });

  it("marks an inserted phrase", () => {
    expect(diffWords("we take alot of pride", "we take a lot of pride")).toEqual([
      { type: "same", text: "we take " },
      { type: "del", text: "alot" },
      { type: "ins", text: "a lot" },
      { type: "same", text: " of pride" },
    ]);
  });

  it("reports no change for identical text", () => {
    expect(diffWords("same text", "same text")).toEqual([{ type: "same", text: "same text" }]);
  });

  it("handles empty text on either side", () => {
    expect(diffWords("", "new")).toEqual([{ type: "ins", text: "new" }]);
    expect(diffWords("old", "")).toEqual([{ type: "del", text: "old" }]);
    expect(diffWords("", "")).toEqual([]);
  });

  it("finds several separate changes", () => {
    const parts = diffWords("teh cat and teh dog", "the cat and the dog");

    expect(parts.filter((part) => part.type !== "same").map((part) => `${part.type}:${part.text}`)).toEqual([
      "del:teh",
      "ins:the",
      "del:teh",
      "ins:the",
    ]);
  });

  it.each([
    ["Me and my team is dedicated", "My team and I are dedicated"],
    ["a b c d e f", "a x c y e f"],
    ["one", "two three"],
    ["  leading and trailing  ", "leading and trailing"],
  ])("can rebuild both texts exactly from %j", (before, after) => {
    const parts = diffWords(before, after);

    expect(join(beforeParts(parts))).toBe(before);
    expect(join(afterParts(parts))).toBe(after);
  });
});

describe("diffWords on long text", () => {
  const words = (count: number, prefix: string) => Array.from({ length: count }, (_, index) => `${prefix}${index}`);

  it("handles two small edits at opposite ends of a very long field without a huge comparison", () => {
    const body = words(8000, "w");
    const before = ["teh", ...body, "compnay"].join(" ");
    const after = ["the", ...body, "company"].join(" ");

    const started = performance.now();
    const parts = diffWords(before, after);
    const took = performance.now() - started;

    expect(join(beforeParts(parts))).toBe(before);
    expect(join(afterParts(parts))).toBe(after);
    expect(parts.filter((part) => part.type === "del").map((part) => part.text)).toEqual(["teh", "compnay"]);
    expect(parts.filter((part) => part.type === "ins").map((part) => part.text)).toEqual(["the", "company"]);
    expect(took).toBeLessThan(1000);
  });

  it("keeps before and after exact when several edits are spread through a long field", () => {
    const before = words(3000, "w");
    const after = [...before];
    for (const index of [10, 700, 1500, 2400, 2990]) {
      after[index] = `${after[index]}x`;
    }

    const parts = diffWords(before.join(" "), after.join(" "));

    expect(join(beforeParts(parts))).toBe(before.join(" "));
    expect(join(afterParts(parts))).toBe(after.join(" "));
    expect(parts.filter((part) => part.type === "del")).toHaveLength(5);
  });

  it("still gives a correct, if coarse, answer when two long texts have little in common", () => {
    const before = words(1500, "a").join(" ");
    const after = words(1500, "b").join(" ");

    const parts = diffWords(before, after);

    expect(join(beforeParts(parts))).toBe(before);
    expect(join(afterParts(parts))).toBe(after);
  });
});

describe("trimContext", () => {
  const long = (count: number, word: string) => Array.from({ length: count }, (_, i) => `${word}${i}`).join(" ");

  it("shortens long unchanged stretches either side of a change", () => {
    const parts = diffWords(`${long(30, "a")} teh ${long(30, "b")}`, `${long(30, "a")} the ${long(30, "b")}`);

    const trimmed = trimContext(parts, 3);

    expect(trimmed[0].text.startsWith("…")).toBe(true);
    expect(trimmed[0].text.endsWith("a27 a28 a29 ")).toBe(true);
    expect(trimmed[trimmed.length - 1].text).toBe(" b0 b1 b2…");
  });

  it("leaves short text alone", () => {
    const parts = diffWords("a compnay here", "a company here");

    expect(trimContext(parts, 6)).toEqual(parts);
  });

  it("keeps the changed parts whole", () => {
    const parts = diffWords(`${long(30, "a")} teh ${long(30, "b")}`, `${long(30, "a")} the ${long(30, "b")}`);

    const changed = trimContext(parts, 2).filter((part) => part.type !== "same");

    expect(changed.map((part) => part.text)).toEqual(["teh", "the"]);
  });

  it("doesn't shorten a long run when nothing changed", () => {
    const parts = diffWords(long(40, "w"), long(40, "w"));

    expect(trimContext(parts, 3)).toEqual(parts);
  });
});
