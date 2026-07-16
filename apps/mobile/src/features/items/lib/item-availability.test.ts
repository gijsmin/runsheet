import { describe, expect, it } from "vitest";
import type { CatalogItem } from "../item.types";
import {
  addItemSheetRows,
  defaultAssignDateId,
  itemAvailability,
} from "./item-availability";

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

describe("addItemSheetRows", () => {
  const sheetAttendee = { guestlistId: "gl-1", eventDateIds: ["d-1", "d-2"] };
  const none = new Map<string, number>();
  const label = (id: string): string =>
    id === "d-1" ? "Show Day 1" : "Build-up Day 2";

  const dated = (patch: Partial<CatalogItem> = {}): CatalogItem =>
    item({
      id: "item-d",
      appliesToMode: "SPECIFIC_DATES",
      dateIds: ["d-1", "d-2"],
      ...patch,
    });

  it("sections a fresh dated item as available on its date", () => {
    const [row] = addItemSheetRows(
      [dated()],
      sheetAttendee,
      "d-1",
      none,
      none,
      label,
    );
    expect(row).toMatchObject({
      kind: "selectable",
      section: "available",
      eventDateId: "d-1",
      available: null,
      maxAdd: 250,
    });
  });

  it("marks a wrong-date item unavailable with the eligible dates", () => {
    const [row] = addItemSheetRows(
      [dated({ dateIds: ["d-2"] })],
      sheetAttendee,
      "d-1",
      none,
      none,
      label,
    );
    expect(row).toEqual({
      kind: "unavailable",
      item: dated({ dateIds: ["d-2"] }),
      reason: "Only available for Build-up Day 2",
    });
  });

  it("keeps an item held anywhere in Already assigned with per-date context", () => {
    const held = new Map([["item-d:d-1", 3]]);
    const [onOwnDate] = addItemSheetRows(
      [dated()],
      sheetAttendee,
      "d-1",
      none,
      held,
      label,
    );
    expect(onOwnDate).toMatchObject({
      section: "alreadyAssigned",
      assignedOnScope: 3,
      assignedTotal: 3,
    });
    const [onOtherDate] = addItemSheetRows(
      [dated()],
      sheetAttendee,
      "d-2",
      none,
      held,
      label,
    );
    expect(onOtherDate).toMatchObject({
      section: "alreadyAssigned",
      eventDateId: "d-2",
      assignedOnScope: 0,
      assignedTotal: 3,
    });
  });

  it("classifies a date-less item as event-wide, already-assigned once held", () => {
    const eventWide = item({ id: "item-e" });
    const [fresh] = addItemSheetRows(
      [eventWide],
      sheetAttendee,
      "d-1",
      none,
      none,
      label,
    );
    expect(fresh).toMatchObject({ section: "eventWide", eventDateId: null });
    const [held] = addItemSheetRows(
      [eventWide],
      sheetAttendee,
      "d-1",
      none,
      new Map([["item-e:", 2]]),
      label,
    );
    expect(held).toMatchObject({
      section: "alreadyAssigned",
      assignedOnScope: 2,
    });
  });

  it("caps maxAdd at the remaining per-date stock", () => {
    const limited = dated({
      quantityLimitMode: "PER_DATE",
      quantityLimit: 8,
    });
    const used = new Map([["item-d:d-1", 5]]);
    const [row] = addItemSheetRows(
      [limited],
      sheetAttendee,
      "d-1",
      used,
      none,
      label,
    );
    expect(row).toMatchObject({ available: 3, maxAdd: 3 });
  });

  it("marks an exhausted unheld item unavailable", () => {
    const limited = dated({ quantityLimitMode: "TOTAL", quantityLimit: 1 });
    const used = new Map([["item-d:d-1", 1]]);
    const [row] = addItemSheetRows(
      [limited],
      sheetAttendee,
      "d-1",
      used,
      none,
      label,
    );
    expect(row).toEqual({
      kind: "unavailable",
      item: limited,
      reason: "None available",
    });
  });
});
