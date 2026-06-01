import type { Item } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { buildItemUpdateActivityMetadata } from "./update-metadata";

const baseItem: Item = {
  id: "11111111-1111-4111-8111-111111111111",
  workspaceId: "22222222-2222-4222-8222-222222222222",
  eventId: "33333333-3333-4333-8333-333333333333",
  name: "VIP pass",
  description: "Original notes",
  category: "access",
  appliesToMode: "not_date_specific",
  assignmentScope: "attendees",
  quantityLimitMode: "unlimited",
  quantityLimit: null,
  color: null,
  icon: null,
  sortOrder: 0,
  status: "active",
  archivedAt: null,
  deletedAt: null,
  createdByUserId: null,
  updatedByUserId: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

describe("buildItemUpdateActivityMetadata", () => {
  it("uses safe changed markers for free-text fields", () => {
    expect(
      buildItemUpdateActivityMetadata({
        current: baseItem,
        patch: {
          name: "Renamed",
          description: "Do not store this raw text",
        },
      }),
    ).toEqual({
      name: { changed: true },
      description: { changed: true },
    });
  });

  it("records bounded scalar deltas and link diffs", () => {
    expect(
      buildItemUpdateActivityMetadata({
        current: baseItem,
        patch: {
          category: "voucher",
          appliesToMode: "specific_dates",
          assignmentScope: "orders",
          quantityLimitMode: "total",
          color: "#AABBCC",
          icon: "ticket",
          quantityLimit: 25,
        },
        dateDiff: {
          added: ["date-2"],
          removed: ["date-1"],
        },
        guestlistDiff: {
          added: ["guestlist-2"],
          removed: ["guestlist-1"],
        },
      }),
    ).toEqual({
      category: { from: "access", to: "voucher" },
      applies_to_mode: {
        from: "not_date_specific",
        to: "specific_dates",
      },
      assignment_scope: { from: "attendees", to: "orders" },
      quantity_limit_mode: { from: "unlimited", to: "total" },
      color: { from: null, to: "#AABBCC" },
      icon: { from: null, to: "ticket" },
      quantity_limit: { from: null, to: 25 },
      added: ["date-2"],
      removed: ["date-1"],
      guestlists: {
        added: ["guestlist-2"],
        removed: ["guestlist-1"],
      },
    });
  });

  it("omits unchanged fields and empty link diffs", () => {
    expect(
      buildItemUpdateActivityMetadata({
        current: baseItem,
        patch: {
          name: baseItem.name,
          category: baseItem.category,
        },
        dateDiff: { added: [], removed: [] },
        guestlistDiff: { added: [], removed: [] },
      }),
    ).toEqual({});
  });
});
