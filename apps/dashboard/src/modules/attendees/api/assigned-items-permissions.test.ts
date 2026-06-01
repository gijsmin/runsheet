import { describe, expect, it } from "vitest";
import { buildAttendeeByDisplayNumberVariables } from "./use-attendee-by-display-id";
import { buildEventAttendeesVariables } from "./use-attendees-list";

/**
 * List-row assigned-item chips are permission-gated because the backend
 * `Attendee.assignedItems` resolver requires `item.view` or `item.assign`.
 */
describe("attendee list assigned item query variables", () => {
  it("does not request assigned items for attendee-view-only users", () => {
    expect(
      buildEventAttendeesVariables({
        eventId: "event-1",
        filter: null,
        first: 50,
        after: null,
        includeAssignedItems: false,
      }).includeAssignedItems,
    ).toBe(false);
    expect(
      buildAttendeeByDisplayNumberVariables({
        eventId: "event-1",
        displayNumber: 1248,
        includeAssignedItems: false,
      }).includeAssignedItems,
    ).toBe(false);
  });

  it("requests assigned items only when the caller has item access", () => {
    expect(
      buildEventAttendeesVariables({
        eventId: "event-1",
        filter: { status: "PENDING" },
        first: 50,
        after: "cursor-1",
        includeAssignedItems: true,
      }).includeAssignedItems,
    ).toBe(true);
    expect(
      buildAttendeeByDisplayNumberVariables({
        eventId: "event-1",
        displayNumber: 1248,
        includeAssignedItems: true,
      }).includeAssignedItems,
    ).toBe(true);
  });
});
