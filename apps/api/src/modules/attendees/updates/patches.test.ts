import type { Attendee } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { buildAttendeeUpdatePlan } from "./patches";

const attendee = {
  id: "attendee-1",
  name: "Ada",
  email: "ada@example.test",
  guestlistId: "guestlist-1",
} as Attendee;

describe("buildAttendeeUpdatePlan", () => {
  it("keeps true no-ops empty", () => {
    expect(
      buildAttendeeUpdatePlan(attendee, {
        name: attendee.name,
        email: attendee.email,
        guestlistId: attendee.guestlistId,
      }),
    ).toMatchObject({
      corePatch: {},
      hasCorePatch: false,
      wantsMove: false,
      hasChanges: false,
    });
  });

  it("builds core audit metadata and delegates child work", () => {
    expect(
      buildAttendeeUpdatePlan(attendee, {
        name: "Ada L.",
        email: null,
        customFieldValues: [],
        eventDateIds: [],
      }),
    ).toMatchObject({
      corePatch: { name: "Ada L.", email: null },
      updatedMetadata: {
        name: { old_display_value: "Ada", new_display_value: "Ada L." },
        email: {
          old_display_value: "ada@example.test",
          new_display_value: null,
        },
      },
      wantsValues: true,
      wantsDates: true,
      hasChanges: true,
    });
  });
});
