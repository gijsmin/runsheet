import { describe, expect, it } from "vitest";
import {
  activeFilterChips,
  activeFilterCount,
  DEFAULT_ATTENDEE_FILTER,
  parseAttendeeFilter,
  serializeAttendeeFilter,
} from "./attendee-filter-model";

const guestlists = [
  { id: "gl-1", name: "VIP" },
  { id: "gl-2", name: "Crew" },
];

describe("attendee-filter-model", () => {
  it("counts only sheet filters (guestlist + pending-sync)", () => {
    expect(activeFilterCount(DEFAULT_ATTENDEE_FILTER)).toBe(0);
    expect(
      activeFilterCount({
        status: "PENDING",
        guestlistId: "gl-1",
        pendingSyncOnly: true,
      }),
    ).toBe(2);
  });

  it("builds removable summary chips with the guestlist name", () => {
    const chips = activeFilterChips(
      { status: "all", guestlistId: "gl-2", pendingSyncOnly: true },
      guestlists,
    );
    expect(chips.map((chip) => chip.key)).toEqual(["guestlist", "pendingSync"]);
    expect(chips[0]?.label).toBe("Crew");
  });

  it("round-trips through serialize/parse and defaults malformed input", () => {
    const model = {
      status: "APPROVED" as const,
      guestlistId: "gl-1",
      pendingSyncOnly: true,
    };
    expect(parseAttendeeFilter(serializeAttendeeFilter(model))).toEqual(model);
    expect(parseAttendeeFilter(null)).toEqual(DEFAULT_ATTENDEE_FILTER);
    expect(parseAttendeeFilter("{not json")).toEqual(DEFAULT_ATTENDEE_FILTER);
    expect(parseAttendeeFilter('{"status":"bogus"}')).toEqual(
      DEFAULT_ATTENDEE_FILTER,
    );
  });
});
