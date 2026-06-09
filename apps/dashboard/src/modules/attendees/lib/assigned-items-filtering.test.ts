import { describe, expect, it } from "vitest";
import { filterAssignedItemGroups } from "@/modules/attendees/lib/assigned-items-filtering";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";
import type {
  AssignedItemsFilter,
  GroupableAssignedItem,
} from "@/modules/attendees/lib/assigned-items-types";

const make = (
  overrides: Partial<GroupableAssignedItem> & Pick<GroupableAssignedItem, "id">,
): GroupableAssignedItem => ({
  status: "APPROVED",
  createdAt: "2026-06-01T00:00:00.000Z",
  eventDate: null,
  item: {
    id: "i1",
    name: "Weekend Ticket",
    category: "Ticket",
    description: null,
    color: null,
    icon: null,
  },
  ...overrides,
});

const filter = (
  overrides: Partial<AssignedItemsFilter>,
): AssignedItemsFilter => ({
  search: "",
  status: "all",
  eventDateIds: [],
  ...overrides,
});

describe("filterAssignedItemRows", () => {
  it("all excludes fully-revoked rows", () => {
    const groups = groupAssignedItems([
      make({ id: "a1", status: "APPROVED" }),
      make({
        id: "a2",
        item: {
          id: "i2",
          name: "Old Pass",
          category: "Access",
          description: null,
          color: null,
          icon: null,
        },
        status: "REVOKED",
      }),
    ]);
    const result = filterAssignedItemGroups(groups, filter({ status: "all" }));
    expect(result.map((group) => group.item.id)).toEqual(["i1"]);
  });

  it("status chips return groups when any nested variant has that status", () => {
    const groups = groupAssignedItems([
      make({ id: "a1", status: "APPROVED" }),
      make({ id: "a2", status: "PENDING" }),
    ]);
    // a1 + a2 are the same item/date (null) → one mixed group/context.
    expect(
      filterAssignedItemGroups(groups, filter({ status: "pending" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemGroups(groups, filter({ status: "approved" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemGroups(groups, filter({ status: "declined" })),
    ).toHaveLength(0);
  });

  it("mixed status filter matches only derived mixed groups", () => {
    const groups = groupAssignedItems([
      make({ id: "a1", status: "APPROVED" }),
      make({ id: "a2", status: "PENDING" }),
      make({
        id: "b1",
        item: {
          id: "i2",
          name: "Parking Pass",
          category: "Logistics",
          description: null,
          color: null,
          icon: null,
        },
        status: "APPROVED",
      }),
    ]);
    const result = filterAssignedItemGroups(
      groups,
      filter({ status: "mixed" }),
    );
    expect(result.map((group) => group.item.id)).toEqual(["i1"]);
  });

  it("downloadable matches only rows with a downloadable summary", () => {
    const groups = groupAssignedItems([
      make({ id: "a1", downloadable: { available: true } }),
      make({
        id: "a2",
        item: {
          id: "i2",
          name: "Wristband",
          category: "Access",
          description: null,
          color: null,
          icon: null,
        },
      }),
    ]);
    const result = filterAssignedItemGroups(
      groups,
      filter({ status: "downloadable" }),
    );
    expect(result.map((group) => group.item.id)).toEqual(["i1"]);
  });

  it("revoked view surfaces revoked rows", () => {
    const groups = groupAssignedItems([make({ id: "a1", status: "REVOKED" })]);
    expect(
      filterAssignedItemGroups(groups, filter({ status: "revoked" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemGroups(groups, filter({ status: "all" })),
    ).toHaveLength(0);
  });

  it("search matches name, description, category, date label, and status", () => {
    const groups = groupAssignedItems([
      make({
        id: "a1",
        item: {
          id: "i1",
          name: "Backstage Wristband",
          category: "Wristband",
          description: "Backstage A",
          color: null,
          icon: null,
        },
        eventDate: {
          id: "d1",
          startsAt: "2026-06-20T12:00:00.000Z",
          endsAt: null,
          name: "Sat Jun 20",
        },
      }),
    ]);
    expect(
      filterAssignedItemGroups(groups, filter({ search: "backstage" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemGroups(groups, filter({ search: "wristband" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemGroups(groups, filter({ search: "sat jun" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemGroups(groups, filter({ search: "approved" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemGroups(groups, filter({ search: "nope" })),
    ).toHaveLength(0);
  });

  it("date filter returns matching groups and marks nested matching variants", () => {
    const groups = groupAssignedItems([
      make({
        id: "a1",
        eventDate: {
          id: "d1",
          startsAt: "2026-06-20T12:00:00.000Z",
          endsAt: null,
          name: "Sat",
        },
      }),
      make({
        id: "a2",
        item: {
          id: "i2",
          name: "VIP",
          category: "Access",
          description: null,
          color: null,
          icon: null,
        },
        eventDate: {
          id: "d2",
          startsAt: "2026-06-21T12:00:00.000Z",
          endsAt: null,
          name: "Sun",
        },
      }),
    ]);
    const result = filterAssignedItemGroups(
      groups,
      filter({ eventDateIds: ["d1"] }),
    );
    expect(result.map((group) => group.item.id)).toEqual(["i1"]);
    expect(result[0]?.matchedVariantKeys).toEqual([
      result[0]?.variants[0]?.key,
    ]);
    expect(result[0]?.variants).toHaveLength(1);
  });

  it("keeps mixed context statuses visible when one nested status matches", () => {
    const groups = groupAssignedItems([
      make({
        id: "a1",
        status: "APPROVED",
        eventDate: {
          id: "d1",
          startsAt: "2026-06-20T12:00:00.000Z",
          endsAt: null,
          name: "Show Day 2",
        },
      }),
      make({
        id: "a2",
        status: "PENDING",
        eventDate: {
          id: "d1",
          startsAt: "2026-06-20T12:00:00.000Z",
          endsAt: null,
          name: "Show Day 2",
        },
      }),
    ]);
    const [result] = filterAssignedItemGroups(
      groups,
      filter({ status: "pending" }),
    );

    expect(
      result?.contexts[0]?.variants.map((variant) => variant.status),
    ).toEqual(["PENDING", "APPROVED"]);
  });
});
