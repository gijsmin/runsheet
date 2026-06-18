import { describe, expect, it } from "vitest";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import {
  buildItemAssignmentTable,
  type CellAllocationStatus,
  type CellSource,
  cellKey,
  DEFAULT_COLUMN_KEY,
  EVENT_COLUMN_KEY,
  QUANTITY_COLUMN_KEY,
} from "./item-assignment-table";

const date = (
  id: string,
  weekday: string,
  dayLabel: string,
): EventDateOption => ({
  id,
  label: `${weekday} ${dayLabel}`,
  weekday,
  dayLabel,
});

const FRI = date("ed_fri", "FRI", "19 Jun");
const SAT = date("ed_sat", "SAT", "20 Jun");
const SUN = date("ed_sun", "SUN", "21 Jun");
const EVENT_DATES = [FRI, SAT, SUN];

const eventItem = (
  id: string,
  name: string,
  category: string,
  sortOrder?: number,
): AssignableItemOption => ({
  id,
  name,
  category,
  icon: null,
  color: null,
  ...(sortOrder === undefined ? {} : { sortOrder }),
  supportsDates: false,
  dates: [],
});

const dateItem = (
  id: string,
  name: string,
  category: string,
  dates: EventDateOption[],
  sortOrder?: number,
): AssignableItemOption => ({
  id,
  name,
  category,
  icon: null,
  color: null,
  ...(sortOrder === undefined ? {} : { sortOrder }),
  supportsDates: true,
  dates,
});

/** Value-only source backed by a `cellKey → quantity` map (the create surface). */
const mapSource =
  (quantities: Map<string, number>): CellSource =>
  (itemId, columnKey) => ({
    value: quantities.get(cellKey(itemId, columnKey)) ?? 0,
  });

const qty = (entries: Array<[string, string, number]>): Map<string, number> =>
  new Map(entries.map(([itemId, col, n]) => [cellKey(itemId, col), n]));

const EMPTY = mapSource(new Map());

describe("buildItemAssignmentTable", () => {
  it("includes an EVENT column first only when a non-date-specific item exists", () => {
    const withEvent = buildItemAssignmentTable({
      items: [eventItem("vip", "VIP", "Credential")],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: EVENT_DATES,
      source: EMPTY,
    });
    expect(withEvent.columns[0]?.key).toBe(DEFAULT_COLUMN_KEY);
    expect(withEvent.columns[0]?.kind).toBe("event");

    const withoutEvent = buildItemAssignmentTable({
      items: [dateItem("band", "Wristband", "Access", [SAT])],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: EVENT_DATES,
      source: EMPTY,
    });
    expect(withoutEvent.columns.some((c) => c.key === DEFAULT_COLUMN_KEY)).toBe(
      false,
    );
  });

  it("renders only selected date columns, in eventDateOptions (chronological) order", () => {
    const table = buildItemAssignmentTable({
      items: [dateItem("band", "Wristband", "Access", [FRI, SAT, SUN])],
      // Intentionally reversed selection order — output must follow event order.
      selectedDateIds: ["ed_sun", "ed_sat"],
      eventDateOptions: EVENT_DATES,
      source: EMPTY,
    });
    expect(table.columns.map((c) => c.key)).toEqual(["ed_sat", "ed_sun"]);
  });

  it("ignores stale/unselected date ids (no phantom columns)", () => {
    const table = buildItemAssignmentTable({
      items: [eventItem("vip", "VIP", "Credential")],
      selectedDateIds: ["ed_sat", "ed_ghost"],
      eventDateOptions: EVENT_DATES,
      source: EMPTY,
    });
    expect(table.columns.map((c) => c.key)).toEqual([
      DEFAULT_COLUMN_KEY,
      "ed_sat",
    ]);
  });

  it("marks cells available per item kind + per-date availability", () => {
    const table = buildItemAssignmentTable({
      items: [
        eventItem("vip", "VIP", "Credential"),
        // Available on Sat only while both Sat + Sun are selected.
        dateItem("band", "Wristband", "Access", [SAT]),
      ],
      selectedDateIds: ["ed_sat", "ed_sun"],
      eventDateOptions: EVENT_DATES,
      source: EMPTY,
    });
    const [vip, band] = table.rows;
    // EVENT item: EVENT available, both date cells dashed.
    expect(vip?.cells.map((c) => c.available)).toEqual([true, false, false]);
    // Date item available only on Sat: EVENT dashed, Sat available, Sun dashed.
    expect(band?.cells.map((c) => c.available)).toEqual([false, true, false]);
  });

  it("keeps zero rows visible but does not count them", () => {
    const table = buildItemAssignmentTable({
      items: [
        eventItem("vip", "VIP", "Credential"),
        eventItem("photo", "Photo Pass", "Credential"),
      ],
      selectedDateIds: [],
      eventDateOptions: EVENT_DATES,
      source: mapSource(qty([["vip", DEFAULT_COLUMN_KEY, 1]])),
    });
    const rows = table.rows;
    expect(rows).toHaveLength(2); // both visible
    expect(table.itemCount).toBe(1); // only VIP counted
    expect(table.unitCount).toBe(1);
  });

  it("does not count quantities in unavailable cells", () => {
    const table = buildItemAssignmentTable({
      items: [dateItem("band", "Wristband", "Access", [SAT])],
      selectedDateIds: ["ed_sat", "ed_sun"],
      eventDateOptions: EVENT_DATES,
      // A stale qty on the Sun cell where the item is NOT available.
      source: mapSource(qty([["band", "ed_sun", 5]])),
    });
    expect(table.itemCount).toBe(0);
    expect(table.unitCount).toBe(0);
  });

  it("renders a flat row list with no category groups", () => {
    const table = buildItemAssignmentTable({
      items: [
        eventItem("vip", "VIP", "Credential", 0),
        dateItem("band", "Wristband", "Access", [SAT], 1),
      ],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: EVENT_DATES,
      source: EMPTY,
    });
    expect(table).not.toHaveProperty("groups");
    expect(table.rows.map((r) => r.itemId)).toEqual(["vip", "band"]);
  });

  it("orders rows by configured item sortOrder, not by category", () => {
    const table = buildItemAssignmentTable({
      items: [
        // Deliberately out of order + category-interleaved: configured order wins.
        dateItem("band", "Wristband", "Access", [SAT], 3),
        eventItem("vip", "VIP", "Credential", 1),
        eventItem("photo", "Photo Pass", "Credential", 2),
      ],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: EVENT_DATES,
      source: EMPTY,
    });
    expect(table.rows.map((r) => r.itemId)).toEqual(["vip", "photo", "band"]);
  });

  it("falls back to name then id when sortOrder is absent", () => {
    const table = buildItemAssignmentTable({
      items: [eventItem("b", "Bravo", "Cat"), eventItem("a", "Alpha", "Cat")],
      selectedDateIds: [],
      eventDateOptions: EVENT_DATES,
      source: EMPTY,
    });
    expect(table.rows.map((r) => r.itemId)).toEqual(["a", "b"]);
  });

  it("exposes category + date scope per row for the metadata line", () => {
    const table = buildItemAssignmentTable({
      items: [
        eventItem("vip", "VIP", "Credential", 1),
        dateItem("band", "Wristband", "Access", [SAT], 2),
      ],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: EVENT_DATES,
      source: EMPTY,
    });
    expect(table.rows.map((r) => [r.category, r.supportsDates])).toEqual([
      ["Credential", false],
      ["Access", true],
    ]);
  });

  it("computes the screenshot totals (3 items · 12 units)", () => {
    const table = buildItemAssignmentTable({
      items: [
        eventItem("vip", "VIP credential", "Credential"),
        eventItem("photo", "Photo Pass", "Credential"),
        dateItem("backstage", "Backstage Wristband", "Access", [SAT, SUN]),
        dateItem("buildup", "Build-up Wristband", "Access", [FRI, SAT, SUN]),
        dateItem("meal", "Meal Voucher", "Voucher", [SAT, SUN]),
        dateItem("drink", "Drink Token", "Voucher", [SAT, SUN]),
        eventItem("merch", "Artist Merch Pack", "Merch"),
      ],
      selectedDateIds: ["ed_sat", "ed_sun"],
      eventDateOptions: EVENT_DATES,
      source: mapSource(
        qty([
          ["vip", DEFAULT_COLUMN_KEY, 1],
          ["backstage", "ed_sat", 2],
          ["backstage", "ed_sun", 4],
          ["meal", "ed_sat", 2],
          ["meal", "ed_sun", 3],
        ]),
      ),
    });
    expect(table.itemCount).toBe(3);
    expect(table.unitCount).toBe(12);
  });

  it("carries per-cell status from the source onto available cells only", () => {
    const statusByCell = new Map<
      string,
      { value: number; status: CellAllocationStatus }
    >([
      [cellKey("band", "ed_sat"), { value: 3, status: "mixed" }],
      [
        cellKey("vip", DEFAULT_COLUMN_KEY),
        { value: 1, status: "all-approved" },
      ],
    ]);
    const source: CellSource = (itemId, columnKey) =>
      statusByCell.get(cellKey(itemId, columnKey)) ?? { value: 0 };

    const table = buildItemAssignmentTable({
      items: [
        eventItem("vip", "VIP", "Credential", 1),
        dateItem("band", "Wristband", "Access", [SAT], 2),
      ],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: EVENT_DATES,
      source,
    });

    const [vip, band] = table.rows;
    // EVENT cell carries its status; the dashed (unavailable) date cell does not.
    expect(vip?.cells[0]).toMatchObject({ value: 1, status: "all-approved" });
    expect(vip?.cells[1]).toEqual({
      columnKey: "ed_sat",
      available: false,
      value: 0,
    });
    // Available date cell carries status; the dashed EVENT cell does not.
    expect(band?.cells[0]).toEqual({
      columnKey: DEFAULT_COLUMN_KEY,
      available: false,
      value: 0,
    });
    expect(band?.cells[1]).toMatchObject({ value: 3, status: "mixed" });
  });
});

describe("buildItemAssignmentTable — single/zero-date quantity column", () => {
  const SINGLE = [SAT];

  it("collapses a single-date event to one display-only Quantity column", () => {
    const table = buildItemAssignmentTable({
      items: [
        eventItem("vip", "VIP", "Credential"),
        dateItem("band", "Wristband", "Access", [SAT]),
      ],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: SINGLE,
      source: EMPTY,
    });
    expect(table.columns).toHaveLength(1);
    expect(table.columns[0]).toMatchObject({
      key: QUANTITY_COLUMN_KEY,
      kind: "quantity",
    });
  });

  it("keeps each cell's semantic key: event-level → EVENT, date-specific → date id", () => {
    const table = buildItemAssignmentTable({
      items: [
        eventItem("vip", "VIP", "Credential", 1),
        dateItem("band", "Wristband", "Access", [SAT], 2),
      ],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: SINGLE,
      source: EMPTY,
    });
    const [vip, band] = table.rows;
    expect(vip?.cells).toHaveLength(1);
    expect(vip?.cells[0]).toMatchObject({
      columnKey: EVENT_COLUMN_KEY,
      available: true,
    });
    expect(band?.cells[0]).toMatchObject({
      columnKey: "ed_sat",
      available: true,
    });
  });

  it("marks a date-specific item unavailable when it doesn't support the single date", () => {
    const table = buildItemAssignmentTable({
      items: [dateItem("band", "Wristband", "Access", [FRI])], // not Sat
      selectedDateIds: ["ed_sat"],
      eventDateOptions: SINGLE, // only Sat
      source: EMPTY,
    });
    expect(table.rows[0]?.cells[0]?.available).toBe(false);
  });

  it("never uses QUANTITY_COLUMN_KEY as a cell key (it is display-only)", () => {
    const table = buildItemAssignmentTable({
      items: [
        eventItem("vip", "VIP", "Credential"),
        dateItem("band", "Wristband", "Access", [SAT]),
        dateItem("ghost", "Ghost", "Access", [FRI]), // unavailable on Sat
      ],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: SINGLE,
      source: EMPTY,
    });
    for (const row of table.rows) {
      for (const cell of row.cells) {
        expect(cell.columnKey).not.toBe(QUANTITY_COLUMN_KEY);
      }
    }
  });

  it("resolves values via the cell's semantic key and counts totals", () => {
    const table = buildItemAssignmentTable({
      items: [
        eventItem("vip", "VIP", "Credential", 1),
        dateItem("band", "Wristband", "Access", [SAT], 2),
      ],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: SINGLE,
      source: mapSource(
        qty([
          ["vip", DEFAULT_COLUMN_KEY, 2],
          ["band", "ed_sat", 3],
        ]),
      ),
    });
    expect(table.rows[0]?.total).toBe(2);
    expect(table.rows[1]?.total).toBe(3);
    expect(table.itemCount).toBe(2);
    expect(table.unitCount).toBe(5);
  });

  it("keeps row.cells aligned 1:1 with columns in single mode", () => {
    const table = buildItemAssignmentTable({
      items: [eventItem("vip", "VIP", "Credential")],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: SINGLE,
      source: EMPTY,
    });
    for (const row of table.rows) {
      expect(row.cells).toHaveLength(table.columns.length);
    }
  });

  it("zero-date events render one Quantity column; date-specific items unavailable", () => {
    const table = buildItemAssignmentTable({
      items: [
        eventItem("vip", "VIP", "Credential", 1),
        dateItem("band", "Wristband", "Access", [SAT], 2),
      ],
      selectedDateIds: [],
      eventDateOptions: [],
      source: EMPTY,
    });
    expect(table.columns).toHaveLength(1);
    expect(table.columns[0]?.kind).toBe("quantity");
    const [vip, band] = table.rows;
    expect(vip?.cells[0]).toMatchObject({
      columnKey: EVENT_COLUMN_KEY,
      available: true,
    });
    expect(band?.cells[0]?.available).toBe(false);
  });
});
