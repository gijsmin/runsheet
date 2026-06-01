import type { CreateAssignedItemInput } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { buildAssignedItemRows } from "./assigned-item-rows";

const base: CreateAssignedItemInput = {
  workspaceId: "ws-1",
  eventId: "ev-1",
  attendeeId: "att-1",
  itemId: "item-1",
  eventDateId: null,
  status: "approved",
  createdByUserId: "user-1",
};

/**
 * Pins the quantity -> rows expansion (spec 0029: one row = one unit). Each row
 * must be an identical `approved` copy of the base assignment.
 */
describe("buildAssignedItemRows", () => {
  it("expands quantity 1 to a single row", () => {
    expect(buildAssignedItemRows(base, 1)).toEqual([base]);
  });

  it("expands quantity N to N identical approved rows", () => {
    const rows = buildAssignedItemRows(base, 3);
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.status === "approved")).toBe(true);
    for (const row of rows) {
      expect(row).toEqual(base);
    }
  });

  it("produces an empty list for quantity 0 (defensive; schema rejects < 1)", () => {
    expect(buildAssignedItemRows(base, 0)).toEqual([]);
  });
});
