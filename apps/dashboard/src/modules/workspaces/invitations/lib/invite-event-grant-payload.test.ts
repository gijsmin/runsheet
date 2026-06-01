import { describe, expect, it } from "vitest";
import { buildInviteEventGrantPayload } from "./invite-event-grant-payload";

describe("buildInviteEventGrantPayload", () => {
  it("returns undefined in the all-events branch regardless of draft", () => {
    expect(
      buildInviteEventGrantPayload({
        draft: [
          { eventId: "ev-a", roleId: "er-a" },
          { eventId: "ev-b", roleId: "er-b" },
        ],
        allEvents: true,
      }),
    ).toBeUndefined();
  });

  it("returns an empty array for an empty draft when not all-events", () => {
    expect(
      buildInviteEventGrantPayload({ draft: [], allEvents: false }),
    ).toEqual([]);
  });

  it("returns the draft as plain { eventId, roleId } entries in input order", () => {
    expect(
      buildInviteEventGrantPayload({
        draft: [
          { eventId: "ev-z", roleId: "er-z" },
          { eventId: "ev-a", roleId: "er-a" },
        ],
        allEvents: false,
      }),
    ).toEqual([
      { eventId: "ev-z", roleId: "er-z" },
      { eventId: "ev-a", roleId: "er-a" },
    ]);
  });

  it("deduplicates exact (eventId, roleId) duplicates", () => {
    expect(
      buildInviteEventGrantPayload({
        draft: [
          { eventId: "ev-a", roleId: "er-a" },
          { eventId: "ev-a", roleId: "er-a" },
          { eventId: "ev-a", roleId: "er-b" },
        ],
        allEvents: false,
      }),
    ).toEqual([
      { eventId: "ev-a", roleId: "er-a" },
      { eventId: "ev-a", roleId: "er-b" },
    ]);
  });
});
