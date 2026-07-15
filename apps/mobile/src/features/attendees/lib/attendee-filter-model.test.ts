import { describe, expect, it } from "vitest";
import {
  type AttendeeFilterModel,
  activeFilterCount,
  activeFilterSummary,
  DEFAULT_ATTENDEE_FILTER,
  parseAttendeeFilter,
  serializeAttendeeFilter,
} from "./attendee-filter-model";

const guestlists = [
  { id: "gl-1", name: "Guests" },
  { id: "gl-2", name: "Crew" },
];

const filter = (
  patch: Partial<AttendeeFilterModel> = {},
): AttendeeFilterModel => ({ ...DEFAULT_ATTENDEE_FILTER, ...patch });

describe("activeFilterCount", () => {
  it("counts every dimension, so the badge never under-reports", () => {
    expect(activeFilterCount(DEFAULT_ATTENDEE_FILTER)).toBe(0);
    expect(activeFilterCount(filter({ status: "APPROVED" }))).toBe(1);
    expect(
      activeFilterCount(
        filter({
          status: "APPROVED",
          checkIn: "not-checked-in",
          guestlistId: "gl-1",
          delivery: "needsAttention",
        }),
      ),
    ).toBe(4);
  });
});

describe("activeFilterSummary", () => {
  it("reads as one line, or nothing at all", () => {
    expect(activeFilterSummary(DEFAULT_ATTENDEE_FILTER, guestlists)).toBeNull();
    expect(
      activeFilterSummary(
        filter({ status: "APPROVED", guestlistId: "gl-1" }),
        guestlists,
      ),
    ).toBe("Approved · Guests");
    expect(
      activeFilterSummary(filter({ delivery: "needsAttention" }), guestlists),
    ).toBe("Needs attention");
  });

  it("survives a guestlist that is no longer downloaded", () => {
    expect(
      activeFilterSummary(filter({ guestlistId: "gone" }), guestlists),
    ).toBe("Guestlist");
  });
});

describe("parseAttendeeFilter", () => {
  it("round-trips, and falls back to the default on anything malformed", () => {
    const model = filter({
      status: "DECLINED",
      checkIn: "checked-in",
      guestlistId: "gl-2",
      delivery: "savedOnDevice",
    });
    expect(parseAttendeeFilter(serializeAttendeeFilter(model))).toEqual(model);
    expect(parseAttendeeFilter(null)).toEqual(DEFAULT_ATTENDEE_FILTER);
    expect(parseAttendeeFilter("{not json")).toEqual(DEFAULT_ATTENDEE_FILTER);
    expect(
      parseAttendeeFilter(JSON.stringify({ status: "bogus", checkIn: 3 })),
    ).toEqual(DEFAULT_ATTENDEE_FILTER);
  });

  it("carries a filter persisted by the previous model across the upgrade", () => {
    // Filters survive a relaunch, per event. Silently widening the roster on an
    // app update would be worse than any parse error.
    expect(
      parseAttendeeFilter(
        JSON.stringify({ status: "checked-in", pendingSyncOnly: true }),
      ),
    ).toEqual(
      filter({
        status: "all",
        checkIn: "checked-in",
        delivery: "savedOnDevice",
      }),
    );
    expect(
      parseAttendeeFilter(
        JSON.stringify({ status: "APPROVED", guestlistId: "gl-1" }),
      ),
    ).toEqual(filter({ status: "APPROVED", guestlistId: "gl-1" }));
  });
});
