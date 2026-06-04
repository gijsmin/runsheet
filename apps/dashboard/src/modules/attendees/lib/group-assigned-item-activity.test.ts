import { describe, expect, it } from "vitest";
import { groupAssignedItemActivity } from "@/modules/attendees/lib/group-assigned-item-activity";

type Row = { id: string; type: string; metadata: unknown };

const created = (
  id: string,
  groupId: string,
  itemId: string,
  eventDateId: string | null,
): Row => ({
  id,
  type: "assigned_item.created",
  metadata: { group_id: groupId, item_id: itemId, event_date_id: eventDateId },
});

const quantityOf = (row: Row): unknown =>
  (row.metadata as Record<string, unknown>).quantity;

describe("groupAssignedItemActivity", () => {
  it("collapses adjacent same-operation units into one row with a count", () => {
    const grouped = groupAssignedItemActivity([
      created("a1", "g1", "item-1", "date-1"),
      created("a2", "g1", "item-1", "date-1"),
      created("a3", "g1", "item-1", "date-1"),
    ]);
    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.id).toBe("a1");
    expect(quantityOf(grouped[0] as Row)).toBe(3);
  });

  it("does not merge rows from different operations, items, or dates", () => {
    const grouped = groupAssignedItemActivity([
      created("a1", "g1", "item-1", "date-1"),
      created("a2", "g2", "item-1", "date-1"), // different group id
      created("a3", "g2", "item-2", "date-1"), // different item
      created("a4", "g2", "item-2", "date-2"), // different date
    ]);
    expect(grouped.map((row) => row.id)).toEqual(["a1", "a2", "a3", "a4"]);
    for (const row of grouped) expect(quantityOf(row)).toBe(1);
  });

  it("only merges adjacent units, not interleaved ones", () => {
    const grouped = groupAssignedItemActivity([
      created("a1", "g1", "item-1", null),
      created("b1", "g2", "item-2", null),
      created("a2", "g1", "item-1", null),
    ]);
    expect(grouped.map((row) => row.id)).toEqual(["a1", "b1", "a2"]);
  });

  it("passes through non-assigned-item rows untouched", () => {
    const other: Row = { id: "x1", type: "attendee.updated", metadata: {} };
    const grouped = groupAssignedItemActivity([other]);
    expect(grouped[0]).toBe(other);
    expect(quantityOf(grouped[0] as Row)).toBeUndefined();
  });

  it("never groups legacy rows missing a group_id", () => {
    const legacy = (id: string): Row => ({
      id,
      type: "assigned_item.created",
      metadata: { item_id: "item-1", event_date_id: null },
    });
    const grouped = groupAssignedItemActivity([legacy("a1"), legacy("a2")]);
    expect(grouped.map((row) => row.id)).toEqual(["a1", "a2"]);
    for (const row of grouped) expect(quantityOf(row)).toBeUndefined();
  });
});
