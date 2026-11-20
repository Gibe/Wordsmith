import { describe, expect, it } from "vitest";
import { wordsmithSectionPath } from "./section-path.js";

describe("wordsmithSectionPath", () => {
  it("is the section's own address when that is where you are", () => {
    expect(wordsmithSectionPath("/umbraco/section/wordsmith")).toBe("/umbraco/section/wordsmith");
  });

  it("drops anything after the section", () => {
    expect(wordsmithSectionPath("/umbraco/section/wordsmith/dashboard/wordsmith-dashboard")).toBe("/umbraco/section/wordsmith");
  });

  it("keeps whatever the backoffice is mounted under", () => {
    expect(wordsmithSectionPath("/cms/umbraco/section/wordsmith/workspace/x")).toBe("/cms/umbraco/section/wordsmith");
  });

  it("falls back to the plain section address when the path isn't in the section", () => {
    expect(wordsmithSectionPath("/umbraco/section/content")).toBe("/section/wordsmith");
  });
});
