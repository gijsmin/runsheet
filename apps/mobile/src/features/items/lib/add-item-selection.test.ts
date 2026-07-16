import { describe, expect, it } from "vitest";
import type { CatalogItem } from "../item.types";
import {
  addItemsUnitCount,
  perDateSummaryLines,
  selectedUnitsForDate,
  selectionKey,
  toSelections,
} from "./add-item-selection";

const item = (id: string, name: string): CatalogItem => ({
  id,
  name,
  category: "ACCESS",
  color: null,
  icon: null,
  appliesToMode: "SPECIFIC_DATES",
  status: "ACTIVE",
  dateIds: ["d-1", "d-2"],
  guestlistIds: [],
  quantityLimitMode: "UNLIMITED",
  quantityLimit: null,
  dateLimits: [],
});

const voucher = item("i-1", "Meal voucher");
const pass = item("i-2", "Day crew pass");
const credential = item("i-3", "VIP credential");
const catalog = [pass, voucher, credential];

const dateLabel = (id: string): string =>
  id === "d-1" ? "Show Day 1" : "Build-up Day 2";

describe("selectionKey", () => {
  it("scopes drafts per (item, date) with an event-wide null form", () => {
    expect(selectionKey("i-1", "d-1")).toBe("i-1:d-1");
    expect(selectionKey("i-1", null)).toBe("i-1:");
    expect(selectionKey("i-1", "d-1")).not.toBe(selectionKey("i-1", "d-2"));
  });
});

describe("toSelections", () => {
  it("round-trips drafts into catalog-ordered selections", () => {
    const drafts = new Map([
      [selectionKey("i-1", "d-1"), 5],
      [selectionKey("i-2", "d-2"), 1],
      [selectionKey("i-3", null), 1],
      [selectionKey("i-1", "d-2"), 0],
      [selectionKey("i-gone", "d-1"), 2],
    ]);
    expect(toSelections(drafts, catalog)).toEqual([
      { item: pass, eventDateId: "d-2", quantity: 1 },
      { item: voucher, eventDateId: "d-1", quantity: 5 },
      { item: credential, eventDateId: null, quantity: 1 },
    ]);
  });

  it("keeps the same item on two dates as two selections", () => {
    const drafts = new Map([
      [selectionKey("i-1", "d-1"), 2],
      [selectionKey("i-1", "d-2"), 3],
    ]);
    const selections = toSelections(drafts, catalog);
    expect(selections).toHaveLength(2);
    expect(addItemsUnitCount(selections)).toBe(5);
  });
});

describe("selectedUnitsForDate", () => {
  it("counts staged units for one date, ignoring the others", () => {
    const drafts = new Map([
      [selectionKey("i-1", "d-1"), 5],
      [selectionKey("i-2", "d-1"), 2],
      [selectionKey("i-2", "d-2"), 1],
      [selectionKey("i-3", null), 1],
    ]);
    expect(selectedUnitsForDate(drafts, "d-1")).toBe(7);
    expect(selectedUnitsForDate(drafts, "d-2")).toBe(1);
    expect(selectedUnitsForDate(drafts, null)).toBe(1);
    expect(selectedUnitsForDate(drafts, "d-9")).toBe(0);
  });
});

describe("perDateSummaryLines", () => {
  it("reads like the classic one-liner for a single scope", () => {
    const lines = perDateSummaryLines(
      toSelections(new Map([[selectionKey("i-1", "d-1"), 5]]), catalog),
      ["d-1", "d-2"],
      dateLabel,
    );
    expect(lines).toEqual(["5 Meal vouchers"]);
  });

  it("prefixes one line per date, in event order, full-event last", () => {
    const drafts = new Map([
      [selectionKey("i-2", "d-2"), 1],
      [selectionKey("i-1", "d-1"), 5],
      [selectionKey("i-3", null), 1],
    ]);
    expect(
      perDateSummaryLines(
        toSelections(drafts, catalog),
        ["d-1", "d-2"],
        dateLabel,
      ),
    ).toEqual([
      "Show Day 1 · 5 Meal vouchers",
      "Build-up Day 2 · 1 Day crew pass",
      "Full event · 1 VIP credential",
    ]);
  });

  it("returns nothing for an empty draft", () => {
    expect(perDateSummaryLines([], ["d-1"], dateLabel)).toEqual([]);
  });
});
