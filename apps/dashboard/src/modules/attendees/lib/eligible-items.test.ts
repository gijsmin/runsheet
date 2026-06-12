import { describe, expect, it } from "vitest";
import {
  filterAttendeeAssignableItems,
  isAttendeeAssignableItem,
  isItemAvailableForEventDates,
  isItemAvailableForGuestlist,
} from "./eligible-items";

describe("isAttendeeAssignableItem", () => {
  it("keeps active attendee-scoped items", () => {
    expect(
      isAttendeeAssignableItem({
        status: "ACTIVE",
        assignmentScope: "ATTENDEES",
      }),
    ).toBe(true);
    expect(
      isAttendeeAssignableItem({
        status: "ACTIVE",
        assignmentScope: "ATTENDEES_AND_ORDERS",
      }),
    ).toBe(true);
  });

  it("drops archived items even when attendee-scoped", () => {
    expect(
      isAttendeeAssignableItem({
        status: "ARCHIVED",
        assignmentScope: "ATTENDEES",
      }),
    ).toBe(false);
  });

  it("drops items that are not attendee-assignable", () => {
    expect(
      isAttendeeAssignableItem({ status: "ACTIVE", assignmentScope: "ORDERS" }),
    ).toBe(false);
    expect(
      isAttendeeAssignableItem({
        status: "ACTIVE",
        assignmentScope: "OPERATIONAL",
      }),
    ).toBe(false);
  });
});

describe("isItemAvailableForGuestlist", () => {
  it("keeps items with no guestlist targeting", () => {
    expect(isItemAvailableForGuestlist({ targetGuestlists: [] }, "crew")).toBe(
      true,
    );
  });

  it("keeps guestlist-targeted items only for matching attendees", () => {
    const item = { targetGuestlists: [{ id: "vip" }] };
    expect(isItemAvailableForGuestlist(item, "vip")).toBe(true);
    expect(isItemAvailableForGuestlist(item, "crew")).toBe(false);
  });
});

describe("isItemAvailableForEventDates", () => {
  const global = { appliesToMode: "NOT_DATE_SPECIFIC", dates: [] };
  const friSat = {
    appliesToMode: "SPECIFIC_DATES",
    dates: [{ id: "fri" }, { id: "sat" }],
  };

  it("keeps non-date-specific items for any selection (incl. empty)", () => {
    expect(isItemAvailableForEventDates(global, [])).toBe(true);
    expect(isItemAvailableForEventDates(global, ["fri"])).toBe(true);
  });

  it("keeps a date-specific item only when its dates overlap the selection", () => {
    expect(isItemAvailableForEventDates(friSat, ["fri"])).toBe(true);
    expect(isItemAvailableForEventDates(friSat, ["sun"])).toBe(false);
  });

  it("hides date-specific items when no dates are selected", () => {
    expect(isItemAvailableForEventDates(friSat, [])).toBe(false);
  });
});

describe("filterAttendeeAssignableItems", () => {
  const open = {
    id: "open",
    status: "ACTIVE",
    assignmentScope: "ATTENDEES",
    targetGuestlists: [],
  };
  const vipOnly = {
    id: "vip-only",
    status: "ACTIVE",
    assignmentScope: "ATTENDEES",
    targetGuestlists: [{ id: "vip" }],
  };

  it("drops guestlist-targeted items that do not match the attendee", () => {
    expect(
      filterAttendeeAssignableItems([open, vipOnly], "crew").map(
        (item) => item.id,
      ),
    ).toEqual(["open"]);
  });

  it("applies date filtering only when a selection is provided", () => {
    const global = {
      id: "global",
      status: "ACTIVE",
      assignmentScope: "ATTENDEES",
      targetGuestlists: [],
      appliesToMode: "NOT_DATE_SPECIFIC",
      dates: [],
    };
    const dated = {
      id: "dated",
      status: "ACTIVE",
      assignmentScope: "ATTENDEES",
      targetGuestlists: [],
      appliesToMode: "SPECIFIC_DATES",
      dates: [{ id: "sat" }],
    };
    // No selection arg → date filtering skipped (both kept).
    expect(
      filterAttendeeAssignableItems([global, dated], "crew").map((i) => i.id),
    ).toEqual(["global", "dated"]);
    // Selection that misses the dated item → only the global item survives.
    expect(
      filterAttendeeAssignableItems([global, dated], "crew", ["fri"]).map(
        (i) => i.id,
      ),
    ).toEqual(["global"]);
  });
});
