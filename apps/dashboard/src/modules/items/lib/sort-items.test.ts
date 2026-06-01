import { describe, expect, it } from "vitest";
import { activeItemIdsAfterMove, sortItemsForDisplay } from "./sort-items";

const items = [
  { id: "b", name: "Beta", sortOrder: 1, status: "ACTIVE" as const },
  { id: "a", name: "Alpha", sortOrder: 0, status: "ACTIVE" as const },
  { id: "c", name: "Archived", sortOrder: 2, status: "ARCHIVED" as const },
];

describe("sortItemsForDisplay", () => {
  it("sorts by sort order, name, and id", () => {
    expect(sortItemsForDisplay(items).map((item) => item.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
});

describe("activeItemIdsAfterMove", () => {
  it("moves only active item ids for reorder", () => {
    expect(activeItemIdsAfterMove(items, "b", -1)).toEqual(["b", "a"]);
    expect(activeItemIdsAfterMove(items, "a", -1)).toEqual(["a", "b"]);
    expect(activeItemIdsAfterMove(items, "c", -1)).toEqual(["a", "b"]);
  });
});
