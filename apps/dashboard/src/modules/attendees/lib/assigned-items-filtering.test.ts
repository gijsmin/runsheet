import { describe, expect, it } from "vitest";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";
import { filterAssignedItemRows } from "@/modules/attendees/lib/assigned-items-filtering";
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
    const rows = groupAssignedItems([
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
    const result = filterAssignedItemRows(rows, filter({ status: "all" }));
    expect(result.map((r) => r.item.id)).toEqual(["i1"]);
  });

  it("status chips match rows where any copy has that status", () => {
    const rows = groupAssignedItems([
      make({ id: "a1", status: "APPROVED" }),
      make({ id: "a2", status: "PENDING" }),
    ]);
    // a1 + a2 are the same item+date (null) → one mixed row.
    expect(
      filterAssignedItemRows(rows, filter({ status: "pending" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemRows(rows, filter({ status: "approved" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemRows(rows, filter({ status: "declined" })),
    ).toHaveLength(0);
  });

  it("downloadable matches only rows with a downloadable summary", () => {
    const rows = groupAssignedItems([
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
    const result = filterAssignedItemRows(
      rows,
      filter({ status: "downloadable" }),
    );
    expect(result.map((r) => r.item.id)).toEqual(["i1"]);
  });

  it("revoked view surfaces revoked rows", () => {
    const rows = groupAssignedItems([make({ id: "a1", status: "REVOKED" })]);
    expect(
      filterAssignedItemRows(rows, filter({ status: "revoked" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemRows(rows, filter({ status: "all" })),
    ).toHaveLength(0);
  });

  it("search matches name, description, category, and date label", () => {
    const rows = groupAssignedItems([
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
      filterAssignedItemRows(rows, filter({ search: "backstage" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemRows(rows, filter({ search: "wristband" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemRows(rows, filter({ search: "sat jun" })),
    ).toHaveLength(1);
    expect(
      filterAssignedItemRows(rows, filter({ search: "nope" })),
    ).toHaveLength(0);
  });

  it("event-date filter keeps only selected dates and drops no-date rows", () => {
    const rows = groupAssignedItems([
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
        eventDate: null,
      }),
    ]);
    const result = filterAssignedItemRows(
      rows,
      filter({ eventDateIds: ["d1"] }),
    );
    expect(result.map((r) => r.eventDate?.id)).toEqual(["d1"]);
  });
});
