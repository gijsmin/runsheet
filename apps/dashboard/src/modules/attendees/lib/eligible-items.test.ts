import { describe, expect, it } from "vitest";
import {
  filterAttendeeAssignableItems,
  isAttendeeAssignableItem,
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
});
