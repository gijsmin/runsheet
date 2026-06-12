import { describe, expect, it } from "vitest";
import {
  itemsCountLabel,
  unitsCountLabel,
} from "./attendee-detail-item-counts";

describe("itemsCountLabel", () => {
  it("uses the singular key for exactly one item type", () => {
    expect(itemsCountLabel(1)).toEqual({
      key: "attendees.detail.page.itemsCount",
      params: { count: 1 },
    });
  });

  it("uses the plural key for zero or many item types", () => {
    expect(itemsCountLabel(0)).toEqual({
      key: "attendees.detail.page.itemsCountPlural",
      params: { count: 0 },
    });
    expect(itemsCountLabel(3)).toEqual({
      key: "attendees.detail.page.itemsCountPlural",
      params: { count: 3 },
    });
  });
});

describe("unitsCountLabel", () => {
  it("uses the singular key for exactly one unit", () => {
    expect(unitsCountLabel(1)).toEqual({
      key: "attendees.detail.page.unitsCount",
      params: { count: 1 },
    });
  });

  it("uses the plural key for zero or many units", () => {
    expect(unitsCountLabel(0)).toEqual({
      key: "attendees.detail.page.unitsCountPlural",
      params: { count: 0 },
    });
    expect(unitsCountLabel(32)).toEqual({
      key: "attendees.detail.page.unitsCountPlural",
      params: { count: 32 },
    });
  });
});
