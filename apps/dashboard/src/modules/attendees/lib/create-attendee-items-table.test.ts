import { describe, expect, it } from "vitest";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import {
  buildInitialItemsTable,
  cellKey,
  DEFAULT_COLUMN_KEY,
  quantitiesToAssignInputs,
} from "@/modules/attendees/lib/create-attendee-items-table";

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

const defaultItem = (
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

const qty = (entries: Array<[string, string, number]>): Map<string, number> =>
  new Map(entries.map(([itemId, col, n]) => [cellKey(itemId, col), n]));

describe("buildInitialItemsTable", () => {
  it("includes a Default column first only when a non-date-specific item exists", () => {
    const withDefault = buildInitialItemsTable({
      items: [defaultItem("vip", "VIP", "Credential")],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: EVENT_DATES,
      quantities: new Map(),
    });
    expect(withDefault.columns[0]?.key).toBe(DEFAULT_COLUMN_KEY);

    const withoutDefault = buildInitialItemsTable({
      items: [dateItem("band", "Wristband", "Access", [SAT])],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: EVENT_DATES,
      quantities: new Map(),
    });
    expect(
      withoutDefault.columns.some((c) => c.key === DEFAULT_COLUMN_KEY),
    ).toBe(false);
  });

  it("renders only selected date columns, in eventDateOptions (chronological) order", () => {
    const table = buildInitialItemsTable({
      items: [dateItem("band", "Wristband", "Access", [FRI, SAT, SUN])],
      // Intentionally reversed selection order — output must follow event order.
      selectedDateIds: ["ed_sun", "ed_sat"],
      eventDateOptions: EVENT_DATES,
      quantities: new Map(),
    });
    expect(table.columns.map((c) => c.key)).toEqual(["ed_sat", "ed_sun"]);
  });

  it("ignores stale/unselected date ids (no phantom columns)", () => {
    const table = buildInitialItemsTable({
      items: [defaultItem("vip", "VIP", "Credential")],
      selectedDateIds: ["ed_sat", "ed_ghost"],
      eventDateOptions: EVENT_DATES,
      quantities: new Map(),
    });
    expect(table.columns.map((c) => c.key)).toEqual([
      DEFAULT_COLUMN_KEY,
      "ed_sat",
    ]);
  });

  it("marks cells available per item kind + per-date availability", () => {
    const table = buildInitialItemsTable({
      items: [
        defaultItem("vip", "VIP", "Credential"),
        // Available on Sat only while both Sat + Sun are selected.
        dateItem("band", "Wristband", "Access", [SAT]),
      ],
      selectedDateIds: ["ed_sat", "ed_sun"],
      eventDateOptions: EVENT_DATES,
      quantities: new Map(),
    });
    const [vip, band] = table.rows;
    // Default item: Default available, both date cells dashed.
    expect(vip?.cells.map((c) => c.available)).toEqual([true, false, false]);
    // Date item available only on Sat: Default dashed, Sat available, Sun dashed.
    expect(band?.cells.map((c) => c.available)).toEqual([false, true, false]);
  });

  it("keeps zero rows visible but does not count them", () => {
    const table = buildInitialItemsTable({
      items: [
        defaultItem("vip", "VIP", "Credential"),
        defaultItem("photo", "Photo Pass", "Credential"),
      ],
      selectedDateIds: [],
      eventDateOptions: EVENT_DATES,
      quantities: qty([["vip", DEFAULT_COLUMN_KEY, 1]]),
    });
    const rows = table.rows;
    expect(rows).toHaveLength(2); // both visible
    expect(table.itemCount).toBe(1); // only VIP counted
    expect(table.unitCount).toBe(1);
  });

  it("does not count quantities in unavailable cells", () => {
    const table = buildInitialItemsTable({
      items: [dateItem("band", "Wristband", "Access", [SAT])],
      selectedDateIds: ["ed_sat", "ed_sun"],
      eventDateOptions: EVENT_DATES,
      // A stale qty on the Sun cell where the item is NOT available.
      quantities: qty([["band", "ed_sun", 5]]),
    });
    expect(table.itemCount).toBe(0);
    expect(table.unitCount).toBe(0);
  });

  it("renders a flat row list with no category groups", () => {
    const table = buildInitialItemsTable({
      items: [
        defaultItem("vip", "VIP", "Credential", 0),
        dateItem("band", "Wristband", "Access", [SAT], 1),
      ],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: EVENT_DATES,
      quantities: new Map(),
    });
    expect(table).not.toHaveProperty("groups");
    expect(table.rows.map((r) => r.itemId)).toEqual(["vip", "band"]);
  });

  it("orders rows by configured item sortOrder, not by category", () => {
    const table = buildInitialItemsTable({
      items: [
        // Deliberately out of order + category-interleaved: configured order wins.
        dateItem("band", "Wristband", "Access", [SAT], 3),
        defaultItem("vip", "VIP", "Credential", 1),
        defaultItem("photo", "Photo Pass", "Credential", 2),
      ],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: EVENT_DATES,
      quantities: new Map(),
    });
    expect(table.rows.map((r) => r.itemId)).toEqual(["vip", "photo", "band"]);
  });

  it("falls back to name then id when sortOrder is absent", () => {
    const table = buildInitialItemsTable({
      items: [
        defaultItem("b", "Bravo", "Cat"),
        defaultItem("a", "Alpha", "Cat"),
      ],
      selectedDateIds: [],
      eventDateOptions: EVENT_DATES,
      quantities: new Map(),
    });
    expect(table.rows.map((r) => r.itemId)).toEqual(["a", "b"]);
  });

  it("exposes category + date scope per row for the metadata line", () => {
    const table = buildInitialItemsTable({
      items: [
        defaultItem("vip", "VIP", "Credential", 1),
        dateItem("band", "Wristband", "Access", [SAT], 2),
      ],
      selectedDateIds: ["ed_sat"],
      eventDateOptions: EVENT_DATES,
      quantities: new Map(),
    });
    expect(table.rows.map((r) => [r.category, r.supportsDates])).toEqual([
      ["Credential", false],
      ["Access", true],
    ]);
  });

  it("computes the screenshot totals (3 items · 12 units)", () => {
    const table = buildInitialItemsTable({
      items: [
        defaultItem("vip", "VIP credential", "Credential"),
        defaultItem("photo", "Photo Pass", "Credential"),
        dateItem("backstage", "Backstage Wristband", "Access", [SAT, SUN]),
        dateItem("buildup", "Build-up Wristband", "Access", [FRI, SAT, SUN]),
        dateItem("meal", "Meal Voucher", "Voucher", [SAT, SUN]),
        dateItem("drink", "Drink Token", "Voucher", [SAT, SUN]),
        defaultItem("merch", "Artist Merch Pack", "Merch"),
      ],
      selectedDateIds: ["ed_sat", "ed_sun"],
      eventDateOptions: EVENT_DATES,
      quantities: qty([
        ["vip", DEFAULT_COLUMN_KEY, 1],
        ["backstage", "ed_sat", 2],
        ["backstage", "ed_sun", 4],
        ["meal", "ed_sat", 2],
        ["meal", "ed_sun", 3],
      ]),
    });
    expect(table.itemCount).toBe(3);
    expect(table.unitCount).toBe(12);
  });
});

describe("quantitiesToAssignInputs", () => {
  const table = (
    items: AssignableItemOption[],
    selectedDateIds: string[],
    quantities: Map<string, number>,
  ) =>
    buildInitialItemsTable({
      items,
      selectedDateIds,
      eventDateOptions: EVENT_DATES,
      quantities,
    });

  it("emits Default cells without an eventDateId and date cells with one", () => {
    const inputs = quantitiesToAssignInputs(
      table(
        [
          defaultItem("vip", "VIP", "Credential"),
          dateItem("band", "Wristband", "Access", [SAT]),
        ],
        ["ed_sat"],
        qty([
          ["vip", DEFAULT_COLUMN_KEY, 1],
          ["band", "ed_sat", 2],
        ]),
      ),
    );
    expect(inputs).toEqual([
      { itemId: "vip", quantity: 1, approvalIntent: "PENDING_REVIEW" },
      {
        itemId: "band",
        eventDateId: "ed_sat",
        quantity: 2,
        approvalIntent: "PENDING_REVIEW",
      },
    ]);
  });

  it("never submits quantities for unselected/removed dates", () => {
    const inputs = quantitiesToAssignInputs(
      table(
        [dateItem("band", "Wristband", "Access", [SAT, SUN])],
        ["ed_sat"], // Sun deselected, but a stale Sun qty remains in the map
        qty([
          ["band", "ed_sat", 2],
          ["band", "ed_sun", 9],
        ]),
      ),
    );
    expect(inputs).toEqual([
      {
        itemId: "band",
        eventDateId: "ed_sat",
        quantity: 2,
        approvalIntent: "PENDING_REVIEW",
      },
    ]);
  });

  it("never submits quantities for unavailable cells or zero/non-integer qty", () => {
    const inputs = quantitiesToAssignInputs(
      table(
        [dateItem("band", "Wristband", "Access", [SAT])],
        ["ed_sat", "ed_sun"],
        qty([
          ["band", DEFAULT_COLUMN_KEY, 4], // unavailable (date-specific item)
          ["band", "ed_sun", 3], // unavailable (item not on Sun)
          ["band", "ed_sat", 0], // zero
        ]),
      ),
    );
    expect(inputs).toEqual([]);
  });
});
