import { describe, expect, it } from "vitest";
import { canReorderItemList } from "./item-list-state";

describe("item list state", () => {
  it("gates reorder to editable active-list views", () => {
    expect(
      canReorderItemList({
        filter: "active",
        isArchivedEvent: false,
        canReorder: true,
      }),
    ).toBe(true);
    expect(
      canReorderItemList({
        filter: "all",
        isArchivedEvent: false,
        canReorder: true,
      }),
    ).toBe(false);
    expect(
      canReorderItemList({
        filter: "active",
        isArchivedEvent: true,
        canReorder: true,
      }),
    ).toBe(false);
  });
});
