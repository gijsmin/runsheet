import { describe, expect, it } from "vitest";
import { buildCreateEventPayload } from "./create-event-payload";
import {
  buildCreateEventFormState,
  buildDateRow,
  buildGuestlistRow,
  buildItemRow,
} from "./test-builders";

describe("buildCreateEventPayload", () => {
  it("maps row ids to positional indices and drops empty fields", () => {
    const payload = buildCreateEventPayload(
      buildCreateEventFormState({
        name: "  Event  ",
        description: "",
        location: " Main Hall ",
        dates: [
          buildDateRow({ id: "date-a" }),
          buildDateRow({
            id: "date-b",
            name: "Rehearsal",
            startsAt: new Date("2026-06-02T10:00:00Z"),
            endsAt: new Date("2026-06-02T12:00:00Z"),
          }),
        ],
        guestlists: [
          buildGuestlistRow({ id: "guest-a", name: "Guests" }),
          buildGuestlistRow({ id: "guest-b", name: "Crew" }),
        ],
        items: [
          buildItemRow({
            dateRowIds: ["date-b"],
            guestlistRowIds: ["guest-b"],
            assignmentScope: "ATTENDEES_AND_ORDERS",
            quantityLimitMode: "TOTAL",
            quantityLimit: "100",
          }),
        ],
      }),
    );

    expect(payload.name).toBe("Event");
    expect(payload.description).toBeUndefined();
    expect(payload.location).toBe("Main Hall");
    expect(payload.items?.[0]?.eventDateIndices).toEqual([1]);
    expect(payload.items?.[0]?.guestlistIndices).toEqual([1]);
    expect(payload.items?.[0]?.assignmentScope).toBe("ATTENDEES_AND_ORDERS");
    expect(payload.items?.[0]?.quantityLimitMode).toBe("TOTAL");
    expect(payload.items?.[0]?.quantityLimit).toBe(100);
  });

  it("maps a guestlist subset to the exact positional indices in selection order", () => {
    const payload = buildCreateEventPayload(
      buildCreateEventFormState({
        name: "Event",
        dates: [buildDateRow()],
        guestlists: [
          buildGuestlistRow({ id: "guest-a", name: "Guests" }),
          buildGuestlistRow({ id: "guest-b", name: "Crew" }),
          buildGuestlistRow({ id: "guest-c", name: "VIP" }),
        ],
        items: [
          buildItemRow({
            appliesToMode: "NOT_DATE_SPECIFIC",
            dateRowIds: [],
            guestlistRowIds: ["guest-c", "guest-a"],
          }),
        ],
      }),
    );

    expect(payload.items?.[0]?.guestlistIndices).toEqual([2, 0]);
  });

  it("omits guestlistIndices for all guestlists and omits items when empty", () => {
    const withoutItems = buildCreateEventPayload(
      buildCreateEventFormState({
        name: "Event",
        dates: [buildDateRow()],
        guestlists: [buildGuestlistRow()],
      }),
    );
    expect(withoutItems.items).toBeUndefined();

    const withAllGuestlists = buildCreateEventPayload(
      buildCreateEventFormState({
        name: "Event",
        dates: [buildDateRow()],
        guestlists: [buildGuestlistRow()],
        items: [
          buildItemRow({
            appliesToMode: "NOT_DATE_SPECIFIC",
            dateRowIds: [],
            guestlistRowIds: [],
          }),
        ],
      }),
    );
    expect(withAllGuestlists.items?.[0]?.guestlistIndices).toBeUndefined();
    expect(withAllGuestlists.items?.[0]?.eventDateIndices).toBeUndefined();
  });
});
