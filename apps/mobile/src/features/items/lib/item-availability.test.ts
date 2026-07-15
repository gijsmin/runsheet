import { describe, expect, it } from "vitest";
import type { CatalogItem } from "../item.types";
import { defaultAssignDateId, itemAvailability } from "./item-availability";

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
  quantityLimitMode: "UNLIMITED",
  quantityLimit: null,
  dateLimits: [],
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

describe("defaultAssignDateId", () => {
  const dates = [
    {
      id: "d-1",
      startsAt: "2026-07-10T08:00:00Z",
      endsAt: "2026-07-10T22:00:00Z",
    },
    {
      id: "d-2",
      startsAt: "2026-07-11T08:00:00Z",
      endsAt: "2026-07-11T22:00:00Z",
    },
    {
      id: "d-3",
      startsAt: "2026-07-12T08:00:00Z",
      endsAt: "2026-07-12T22:00:00Z",
    },
  ];

  it("picks the date whose window covers now — the operator's working date", () => {
    expect(
      defaultAssignDateId(
        ["d-1", "d-2", "d-3"],
        dates,
        new Date("2026-07-11T14:00:00Z"),
      ),
    ).toBe("d-2");
  });

  it("falls back to the first eligible date before the event", () => {
    expect(
      defaultAssignDateId(
        ["d-2", "d-3"],
        dates,
        new Date("2026-07-01T10:00:00Z"),
      ),
    ).toBe("d-2");
  });

  it("falls back to the first eligible date after the event", () => {
    expect(
      defaultAssignDateId(
        ["d-1", "d-2"],
        dates,
        new Date("2026-08-01T10:00:00Z"),
      ),
    ).toBe("d-1");
  });

  it("ignores a covering date the item is not eligible on", () => {
    expect(
      defaultAssignDateId(
        ["d-1", "d-3"],
        dates,
        new Date("2026-07-11T14:00:00Z"),
      ),
    ).toBe("d-1");
  });

  it("returns null with no eligible dates", () => {
    expect(defaultAssignDateId([], dates, new Date())).toBeNull();
  });
});
