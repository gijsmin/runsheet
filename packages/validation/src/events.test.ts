import { describe, expect, it } from "vitest";
import {
  createEventDateInputSchema,
  createEventInputSchema,
  eventSlugSchema,
  eventsConnectionArgsSchema,
  eventsConnectionFilterSchema,
  grantEventMembershipInputSchema,
  updateEventInputSchema,
} from "./events";

describe("event validation schemas", () => {
  it("normalizes event list args and rejects conflicting filters", () => {
    expect(eventsConnectionArgsSchema.parse({})).toEqual({
      first: 25,
      after: null,
    });
    expect(
      eventsConnectionFilterSchema.parse({
        search: " Launch ",
      }),
    ).toEqual({
      status: undefined,
      scheduleState: undefined,
      search: "Launch",
    });
    expect(
      eventsConnectionFilterSchema.safeParse({
        status: "ACTIVE",
        scheduleState: "UPCOMING",
      }).success,
    ).toBe(false);
  });

  it("validates event create and update payloads", () => {
    expect(eventSlugSchema.parse("  launch-night  ")).toBe("launch-night");
    expect(
      createEventInputSchema.parse({
        name: " Launch Night ",
        timezone: " Europe/Amsterdam ",
        dates: [
          {
            startsAt: "2026-05-24T10:00:00.000Z",
            endsAt: "2026-05-24T12:00:00.000Z",
            isShowDay: true,
          },
        ],
        guestlists: [{ name: " Guests " }],
      }),
    ).toMatchObject({
      name: "Launch Night",
      timezone: "Europe/Amsterdam",
      guestlists: [{ name: "Guests" }],
    });
    expect(updateEventInputSchema.parse({ location: null })).toEqual({
      location: null,
    });
    expect(updateEventInputSchema.safeParse({}).success).toBe(false);
  });

  it("validates event date windows and membership grants", () => {
    expect(
      createEventDateInputSchema.safeParse({
        startsAt: "2026-05-24T12:00:00.000Z",
        endsAt: "2026-05-24T10:00:00.000Z",
      }).success,
    ).toBe(false);

    const id = "8e87f991-2357-48ab-997b-620132a3b2c4";
    expect(
      grantEventMembershipInputSchema.safeParse({
        workspaceMembershipId: id,
        roleId: id,
        eventId: id,
      }).success,
    ).toBe(true);
  });
});
