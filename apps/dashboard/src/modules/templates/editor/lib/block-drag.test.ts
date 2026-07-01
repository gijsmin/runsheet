import { describe, expect, it } from "vitest";
import { reorderBlockIdsForDrag } from "./block-drag";

describe("reorderBlockIdsForDrag", () => {
  it("moves the active id before the drop target id", () => {
    expect(reorderBlockIdsForDrag(["a", "b", "c"], "c", "a")).toEqual([
      "c",
      "a",
      "b",
    ]);
  });

  it("returns null for no-op and stale drag ids", () => {
    expect(reorderBlockIdsForDrag(["a", "b"], "a", "a")).toBeNull();
    expect(reorderBlockIdsForDrag(["a", "b"], "missing", "a")).toBeNull();
    expect(reorderBlockIdsForDrag(["a", "b"], "a", null)).toBeNull();
  });
});
