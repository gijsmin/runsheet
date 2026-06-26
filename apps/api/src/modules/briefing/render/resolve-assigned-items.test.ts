import { describe, expect, it } from "vitest";
import type {
  BriefingAssignedItem,
  BriefingData,
  BriefingEventDate,
} from "./briefing-data";
import { resolveAssignedItemsBlock } from "./resolve-assigned-items";

const item = (
  over: Partial<BriefingAssignedItem> = {},
): BriefingAssignedItem => ({
  itemId: "i1",
  itemName: "Drink token",
  note: null,
  category: "voucher",
  status: "approved",
  eventDateId: null,
  ...over,
});

const data = (
  over: {
    assignedItems?: BriefingAssignedItem[];
    eventDates?: BriefingEventDate[];
  } = {},
): BriefingData => ({
  attendee: {} as unknown as BriefingData["attendee"],
  guestlist: {} as unknown as BriefingData["guestlist"],
  event: {} as unknown as BriefingData["event"],
  customFieldValues: new Map(),
  customFields: [],
  assignedItems: over.assignedItems ?? [],
  eventDates: over.eventDates ?? [],
});

const cfg = (
  over: Partial<{
    groupBy: "none" | "category" | "date";
    showStatus: boolean;
  }> = {},
): { groupBy: "none" | "category" | "date"; showStatus: boolean } => ({
  groupBy: "date",
  showStatus: false,
  ...over,
});

describe("resolveAssignedItemsBlock", () => {
  it("aggregates one-row-per-unit assignments into quantities", () => {
    const block = resolveAssignedItemsBlock(
      cfg({ groupBy: "none" }),
      data({
        assignedItems: [
          item(),
          item(),
          item({ itemId: "i2", itemName: "Parking" }),
        ],
      }),
    );
    expect(block?.groups[0]?.items).toEqual([
      { quantity: 2, name: "Drink token" },
      { quantity: 1, name: "Parking" },
    ]);
  });

  it("groups by date with 'All event days' for date-less items, in date order", () => {
    const block = resolveAssignedItemsBlock(
      cfg({ groupBy: "date" }),
      data({
        eventDates: [
          { id: "d1", label: "Saturday 16 May" },
          { id: "d2", label: "Sunday 17 May" },
        ],
        assignedItems: [
          item({ itemId: "i1", itemName: "Wristband", eventDateId: "d1" }),
          item({ itemId: "i2", itemName: "Pass", eventDateId: null }),
        ],
      }),
    );
    expect(block?.groups.map((group) => group.label)).toEqual([
      "Saturday 16 May",
      "All event days",
    ]);
    expect(block?.groups[0]?.items).toEqual([
      { quantity: 1, name: "Wristband" },
    ]);
    expect(block?.groups[1]?.items).toEqual([{ quantity: 1, name: "Pass" }]);
  });

  it("includes notes below the item when present", () => {
    const block = resolveAssignedItemsBlock(
      cfg({ groupBy: "none" }),
      data({ assignedItems: [item({ note: "Collect at gate" })] }),
    );
    expect(block?.groups[0]?.items[0]).toEqual({
      quantity: 1,
      name: "Drink token",
      note: "Collect at gate",
    });
  });

  it("includes status only when showStatus is true (off by default)", () => {
    const withStatus = resolveAssignedItemsBlock(
      cfg({ groupBy: "none", showStatus: true }),
      data({ assignedItems: [item()] }),
    );
    expect(withStatus?.groups[0]?.items[0]).toMatchObject({
      status: "approved",
    });

    const without = resolveAssignedItemsBlock(
      cfg({ groupBy: "none", showStatus: false }),
      data({ assignedItems: [item()] }),
    );
    expect(without?.groups[0]?.items[0]).not.toHaveProperty("status");
  });

  it("excludes declined and revoked items", () => {
    const block = resolveAssignedItemsBlock(
      cfg({ groupBy: "none" }),
      data({
        assignedItems: [
          item({ status: "declined" }),
          item({ itemId: "i2", itemName: "Keep", status: "approved" }),
        ],
      }),
    );
    expect(block?.groups[0]?.items).toEqual([{ quantity: 1, name: "Keep" }]);
  });

  it("returns null (omit block) when no visible items resolve", () => {
    expect(
      resolveAssignedItemsBlock(cfg(), data({ assignedItems: [] })),
    ).toBeNull();
    expect(
      resolveAssignedItemsBlock(
        cfg(),
        data({ assignedItems: [item({ status: "revoked" })] }),
      ),
    ).toBeNull();
  });
});
