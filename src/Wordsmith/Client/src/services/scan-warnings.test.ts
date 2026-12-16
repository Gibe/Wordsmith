import { describe, expect, it } from "vitest";
import { groupWarnings } from "./scan-warnings.js";

const reason = "Umbraco.AI chat request failed for profile 'wordsmith-grammar-check'. Check the Connection.";

function grammar(page: string, id: number, field: string, why = reason) {
  return `Skipped grammar check for ${page} (${id})/${field}: ${why}`;
}

describe("groupWarnings", () => {
  it("returns nothing when there are no warnings", () => {
    expect(groupWarnings([])).toEqual([]);
  });

  it("puts skipped checks that failed for the same reason in one group", () => {
    const groups = groupWarnings([
      grammar("About Us", 1057, "title"),
      grammar("About Us", 1057, "bodyText"),
      grammar("Contact", 1059, "bodyText"),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ kind: "grammar", message: reason, fieldCount: 3, pageCount: 2 });
    expect(groups[0].targets).toEqual([
      { page: "About Us", field: "title" },
      { page: "About Us", field: "bodyText" },
      { page: "Contact", field: "bodyText" },
    ]);
  });

  it("keeps different reasons apart, in the order they first appeared", () => {
    const groups = groupWarnings([grammar("A", 1, "x", "timed out"), grammar("B", 2, "x", "rate limited"), grammar("C", 3, "x", "timed out")]);

    expect(groups.map((group) => group.message)).toEqual(["timed out", "rate limited"]);
    expect(groups.map((group) => group.fieldCount)).toEqual([2, 1]);
  });

  it("keeps spell check and grammar check apart even for the same reason", () => {
    const groups = groupWarnings([
      "Skipped spell check for A (1)/x: broke",
      "Skipped grammar check for A (1)/x: broke",
    ]);

    expect(groups.map((group) => group.kind)).toEqual(["spelling", "grammar"]);
  });

  it("reads a page name that contains a colon or brackets", () => {
    const [group] = groupWarnings([grammar("Our Services: Care (UK)", 1058, "title")]);

    expect(group.targets).toEqual([{ page: "Our Services: Care (UK)", field: "title" }]);
    expect(group.message).toBe(reason);
  });

  it("reads the path of a field inside a block", () => {
    const [group] = groupWarnings([grammar("Home", 1050, "blocks > block[0] > richBody")]);

    expect(group.targets).toEqual([{ page: "Home", field: "blocks > block[0] > richBody" }]);
  });

  it("keeps a reason that has a colon in it whole", () => {
    const [group] = groupWarnings([grammar("Home", 1050, "title", "HTTP 429: too many requests")]);

    expect(group.message).toBe("HTTP 429: too many requests");
  });

  it("counts a page once however many of its fields were skipped", () => {
    const [group] = groupWarnings([grammar("A", 1, "x"), grammar("A", 1, "y"), grammar("A", 1, "z")]);

    expect(group.fieldCount).toBe(3);
    expect(group.pageCount).toBe(1);
  });

  it("tells two pages with the same name apart by their ids", () => {
    const [group] = groupWarnings([grammar("News", 10, "title"), grammar("News", 11, "title")]);

    expect(group.pageCount).toBe(2);
  });

  it("passes a warning it doesn't recognise through as it is", () => {
    const groups = groupWarnings(["Something else went wrong."]);

    expect(groups).toEqual([{ kind: "other", message: "Something else went wrong.", targets: [], fieldCount: 0, pageCount: 0 }]);
  });
});
