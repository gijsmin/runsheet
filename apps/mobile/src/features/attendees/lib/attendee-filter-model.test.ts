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
    expect(activeFilterCount(filter({ approval: "APPROVED" }))).toBe(1);
    expect(
      activeFilterCount(
        filter({
          approval: "APPROVED",
          checkIn: "to-go",
          guestlistIds: ["gl-1", "gl-2"],
          needsAttention: true,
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
        filter({ approval: "APPROVED", guestlistIds: ["gl-1"] }),
        guestlists,
      ),
    ).toBe("Guests · Approved");
    expect(
      activeFilterSummary(filter({ needsAttention: true }), guestlists),
    ).toBe("Needs attention");
  });

  it("survives a guestlist that is no longer downloaded", () => {
    expect(
      activeFilterSummary(filter({ guestlistIds: ["gone"] }), guestlists),
    ).toBe("Guestlist");
  });
});

describe("parseAttendeeFilter", () => {
  it("round-trips, and falls back to the default on anything malformed", () => {
    const model = filter({
      approval: "DECLINED",
      checkIn: "checked-in",
      guestlistIds: ["gl-2", "gl-1"],
      needsAttention: true,
    });
    expect(parseAttendeeFilter(serializeAttendeeFilter(model))).toEqual(model);
    expect(parseAttendeeFilter(null)).toEqual(DEFAULT_ATTENDEE_FILTER);
    expect(parseAttendeeFilter("{not json")).toEqual(DEFAULT_ATTENDEE_FILTER);
    expect(
      parseAttendeeFilter(JSON.stringify({ approval: "bogus", checkIn: 3 })),
    ).toEqual(DEFAULT_ATTENDEE_FILTER);
  });

  it("discards filters persisted by the previous model shapes", () => {
    // The old single-guestlist / delivery-radio shape has no faithful mapping
    // onto the multi-select model — dropping to the default beats guessing.
    expect(
      parseAttendeeFilter(
        JSON.stringify({ status: "checked-in", pendingSyncOnly: true }),
      ),
    ).toEqual(DEFAULT_ATTENDEE_FILTER);
    expect(
      parseAttendeeFilter(
        JSON.stringify({
          status: "APPROVED",
          checkIn: "all",
          guestlistId: "gl-1",
          delivery: "all",
        }),
      ),
    ).toEqual(DEFAULT_ATTENDEE_FILTER);
  });
});
