import { describe, expect, it } from "vitest";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import {
  type DetailItemSource,
  groupAttendeeDetailItems,
} from "@/modules/attendees/lib/attendee-detail-items";
import { buildAssignedItemsAllocationMatrix } from "./allocation-matrix";
import { cellKey, EVENT_COLUMN_KEY } from "./item-assignment-table";

const DAY1: EventDateOption = {
  id: "d1",
  label: "Show Day 1",
  weekday: "MON",
  dayLabel: "Show Day 1",
  isShowDay: true,
};
const DAY2: EventDateOption = {
  id: "d2",
  label: "Show Day 2",
  weekday: "TUE",
  dayLabel: "Show Day 2",
  isShowDay: true,
};

const VIP: AssignableItemOption = {
  id: "vip",
  name: "VIP Wristband",
  category: "ACCESS",
  icon: "wristband",
  color: "#5E6AD2",
  sortOrder: 0,
  supportsDates: false,
  dates: [],
};
const MEAL: AssignableItemOption = {
  id: "meal",
  name: "Meal Voucher",
  category: "VOUCHER",
  icon: "meal",
  color: "#D97706",
  sortOrder: 1,
  supportsDates: true,
  dates: [DAY1, DAY2],
};
const PRESS: AssignableItemOption = {
  id: "press",
  name: "Press Accreditation",
  category: "ACCESS",
  icon: "press",
  color: "#5E6AD2",
  sortOrder: 2,
  supportsDates: false,
  dates: [],
};

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const src = (
  id: string,
  itemId: string,
  status: DetailItemSource["status"],
  dateId: "d1" | "d2" | null,
): DetailItemSource => ({
  id,
  status,
  item: {
    id: itemId,
    name: itemId,
    category: "VOUCHER",
    color: null,
    icon: null,
  },
  eventDate: dateId
    ? {
        id: dateId,
        name: dateId === "d1" ? "Show Day 1" : "Show Day 2",
        startsAt:
          dateId === "d1"
            ? "2026-06-20T08:00:00.000Z"
            : "2026-06-21T08:00:00.000Z",
        isShowDay: true,
      }
    : null,
});

/** VIP on EVENT (1 approved); Meal d1 (10 pending); Meal d2 (4 approved + 4 pending). */
const liveGroups = () =>
  groupAttendeeDetailItems([
    src("vip-a1", "vip", "APPROVED", null),
    ...range(10).map((i) => src(`meal-d1-p${i}`, "meal", "PENDING", "d1")),
    ...range(4).map((i) => src(`meal-d2-a${i}`, "meal", "APPROVED", "d2")),
    ...range(4).map((i) => src(`meal-d2-p${i}`, "meal", "PENDING", "d2")),
  ]);

describe("buildAssignedItemsAllocationMatrix — columns", () => {
  it("renders EVENT + the selected attendee dates, in order", () => {
    const matrix = buildAssignedItemsAllocationMatrix({
      groups: liveGroups(),
      items: [VIP, MEAL],
      eventDateOptions: [DAY1, DAY2],
      selectedDateIds: ["d1", "d2"],
    });
    expect(matrix.table.columns.map((c) => c.key)).toEqual([
      EVENT_COLUMN_KEY,
      "d1",
      "d2",
    ]);
  });

  it("carries show-day metadata on date columns", () => {
    const matrix = buildAssignedItemsAllocationMatrix({
      groups: liveGroups(),
      items: [VIP, MEAL],
      eventDateOptions: [DAY1, DAY2],
      selectedDateIds: ["d1", "d2"],
    });
    const d1 = matrix.table.columns.find((c) => c.key === "d1");
    expect(d1?.kind).toBe("date");
    expect(d1?.date?.isShowDay).toBe(true);
  });
});

describe("buildAssignedItemsAllocationMatrix — cells", () => {
  const matrix = () =>
    buildAssignedItemsAllocationMatrix({
      groups: liveGroups(),
      items: [VIP, MEAL],
      eventDateOptions: [DAY1, DAY2],
      selectedDateIds: ["d1", "d2"],
    });

  it("maps the no-date allocation to the EVENT column (eventDateId null)", () => {
    const cell = matrix().cells.get(cellKey("vip", EVENT_COLUMN_KEY));
    expect(cell).toMatchObject({
      eventDateId: null,
      available: true,
      total: 1,
      breakdown: { approved: 1, pending: 0, requested: 0 },
    });
  });

  it("splits approved/pending into the breakdown per date cell", () => {
    const cells = matrix().cells;
    expect(cells.get(cellKey("meal", "d1"))).toMatchObject({
      eventDateId: "d1",
      total: 10,
      breakdown: { approved: 0, pending: 10, requested: 0 },
    });
    expect(cells.get(cellKey("meal", "d2"))).toMatchObject({
      eventDateId: "d2",
      total: 8,
      breakdown: { approved: 4, pending: 4, requested: 0 },
    });
  });

  it("flags unavailable cells (date item on EVENT, event item on a date)", () => {
    const cells = matrix().cells;
    expect(cells.get(cellKey("meal", EVENT_COLUMN_KEY))?.available).toBe(false);
    expect(cells.get(cellKey("vip", "d1"))?.available).toBe(false);
  });

  it("carries the cell's copy records for cell-scoped actions", () => {
    const cell = matrix().cells.get(cellKey("meal", "d1"));
    expect(cell?.records).toHaveLength(10);
    expect(cell?.records.every((r) => r.status === "PENDING")).toBe(true);
  });

  it("requested is present and 0 for the live builder", () => {
    for (const cell of matrix().cells.values()) {
      expect(cell.breakdown.requested).toBe(0);
    }
  });
});

describe("buildAssignedItemsAllocationMatrix — totals", () => {
  it("counts item types, units (all statuses), and status totals", () => {
    const matrix = buildAssignedItemsAllocationMatrix({
      groups: liveGroups(),
      items: [VIP, MEAL],
      eventDateOptions: [DAY1, DAY2],
      selectedDateIds: ["d1", "d2"],
    });
    expect(matrix.table.itemCount).toBe(2);
    expect(matrix.table.unitCount).toBe(19); // 1 + 10 + 8
    expect(matrix.statusTotals).toEqual({
      approved: 5,
      pending: 14,
      requested: 0,
    });
  });

  it("excludes declined/revoked copies from cell totals", () => {
    const groups = groupAttendeeDetailItems([
      src("a1", "meal", "APPROVED", "d1"),
      src("a2", "meal", "DECLINED", "d1"),
      src("a3", "meal", "REVOKED", "d1"),
    ]);
    const matrix = buildAssignedItemsAllocationMatrix({
      groups,
      items: [MEAL],
      eventDateOptions: [DAY1, DAY2],
      selectedDateIds: ["d1", "d2"],
    });
    expect(matrix.cells.get(cellKey("meal", "d1"))).toMatchObject({
      total: 1,
      breakdown: { approved: 1, pending: 0, requested: 0 },
    });
  });
});

describe("buildAssignedItemsAllocationMatrix — requested (stories)", () => {
  it("injects requested into existing and allocation-less cells via requestedByCell", () => {
    const requestedByCell = new Map<string, number>([
      [cellKey("meal", "d2"), 2],
      [cellKey("press", EVENT_COLUMN_KEY), 2],
    ]);
    const matrix = buildAssignedItemsAllocationMatrix({
      groups: liveGroups(),
      items: [VIP, MEAL, PRESS],
      eventDateOptions: [DAY1, DAY2],
      selectedDateIds: ["d1", "d2"],
      requestedByCell,
    });
    // Existing mixed cell gains a requested portion.
    expect(matrix.cells.get(cellKey("meal", "d2"))).toMatchObject({
      total: 10,
      breakdown: { approved: 4, pending: 4, requested: 2 },
    });
    // Allocation-less, requested-only cell surfaces with empty records.
    expect(matrix.cells.get(cellKey("press", EVENT_COLUMN_KEY))).toMatchObject({
      available: true,
      total: 2,
      breakdown: { approved: 0, pending: 0, requested: 2 },
      records: [],
    });
    expect(matrix.statusTotals.requested).toBe(4);
  });
});

describe("buildAssignedItemsAllocationMatrix — single-date quantity column", () => {
  it("collapses to one quantity column, mapping event-level + date allocations", () => {
    const groups = groupAttendeeDetailItems([
      src("vip-a1", "vip", "APPROVED", null),
      ...range(3).map((i) => src(`meal-d1-a${i}`, "meal", "APPROVED", "d1")),
    ]);
    const matrix = buildAssignedItemsAllocationMatrix({
      groups,
      items: [VIP, MEAL],
      eventDateOptions: [DAY1], // single-date event
      selectedDateIds: ["d1"],
    });

    // One display-only quantity column (no EVENT/date split).
    expect(matrix.table.columns).toHaveLength(1);
    expect(matrix.table.columns[0]?.kind).toBe("quantity");

    // Event-level allocation stays keyed by EVENT_COLUMN_KEY (eventDateId null).
    expect(matrix.cells.get(cellKey("vip", EVENT_COLUMN_KEY))).toMatchObject({
      eventDateId: null,
      available: true,
      total: 1,
    });
    // Date-specific allocation stays keyed by the single date id.
    expect(matrix.cells.get(cellKey("meal", "d1"))).toMatchObject({
      eventDateId: "d1",
      available: true,
      total: 3,
    });
    expect(matrix.table.itemCount).toBe(2);
    expect(matrix.table.unitCount).toBe(4);
  });
});
