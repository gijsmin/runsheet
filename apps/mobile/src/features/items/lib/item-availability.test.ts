import { describe, expect, it } from "vitest";
import type { CatalogItem } from "../item.types";
import { itemAvailability } from "./item-availability";

const item = (patch: Partial<CatalogItem> = {}): CatalogItem => ({
  id: "item-1",
  name: "Crew wristband",
  category: "ACCESS",
  color: null,
  icon: null,
  appliesToMode: "NOT_DATE_SPECIFIC",
  status: "ACTIVE",
  dateIds: [],
  guestlistIds: [],
  ...patch,
});

const attendee = { guestlistId: "gl-1", eventDateIds: ["d-1", "d-2"] };

describe("itemAvailability", () => {
  it("treats an empty target list as every guestlist — the server's rule", () => {
    expect(itemAvailability(item(), attendee)).toEqual({
      assignable: true,
      requiresDate: false,
      dateIds: [],
    });
  });

  it("says why an item is off-limits rather than hiding it", () => {
    expect(
      itemAvailability(item({ guestlistIds: ["gl-9"] }), attendee),
    ).toEqual({
      assignable: false,
      reason: "Not available for this guestlist",
    });
  });

  it("offers only dates the item allows AND the attendee attends", () => {
    expect(
      itemAvailability(
        item({ appliesToMode: "SPECIFIC_DATES", dateIds: ["d-2", "d-9"] }),
        attendee,
      ),
    ).toEqual({ assignable: true, requiresDate: true, dateIds: ["d-2"] });
  });

  it("blocks a dated item with no date in common", () => {
    expect(
      itemAvailability(
        item({ appliesToMode: "SPECIFIC_DATES", dateIds: ["d-9"] }),
        attendee,
      ),
    ).toEqual({
      assignable: false,
      reason: "Not available on this attendee's dates",
    });
  });
});
