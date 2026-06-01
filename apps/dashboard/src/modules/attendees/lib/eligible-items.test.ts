import { describe, expect, it } from "vitest";
import { isAttendeeAssignableItem } from "./eligible-items";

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
