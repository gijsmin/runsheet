import { describe, expect, it } from "vitest";
import type { EventDateOption } from "./assigned-items-types";
import {
  type CheckInDateOption,
  getDefaultAttendeeEventDateIds,
  getDefaultCheckInDateId,
  getEventDateMode,
  isAttendeeDateSelectionRequired,
  shouldShowAttendeeDateSelector,
  validateAttendeeEventDateSelection,
} from "./event-date-behavior";

const opt = (id: string, isShowDay = false): EventDateOption => ({
  id,
  label: id,
  isShowDay,
});

describe("getEventDateMode", () => {
  it("returns none for zero dates", () => {
    expect(getEventDateMode([])).toEqual({ type: "none" });
  });

  it("returns single with the only date id", () => {
    expect(getEventDateMode([opt("d1")])).toEqual({
      type: "single",
      dateId: "d1",
    });
  });

  it("returns multi with ids in input (chronological) order", () => {
    expect(getEventDateMode([opt("d1"), opt("d2"), opt("d3")])).toEqual({
      type: "multi",
      dateIds: ["d1", "d2", "d3"],
    });
  });
});

describe("shouldShowAttendeeDateSelector / isAttendeeDateSelectionRequired", () => {
  it("are true only for multi", () => {
    const none = getEventDateMode([]);
    const single = getEventDateMode([opt("d1")]);
    const multi = getEventDateMode([opt("d1"), opt("d2")]);
    for (const [mode, expected] of [
      [none, false],
      [single, false],
      [multi, true],
    ] as const) {
      expect(shouldShowAttendeeDateSelector(mode)).toBe(expected);
      expect(isAttendeeDateSelectionRequired(mode)).toBe(expected);
    }
  });
});

describe("getDefaultAttendeeEventDateIds", () => {
  it("none → []", () => {
    expect(getDefaultAttendeeEventDateIds({ type: "none" })).toEqual([]);
  });

  it("single → [dateId]", () => {
    expect(
      getDefaultAttendeeEventDateIds({ type: "single", dateId: "d1" }),
    ).toEqual(["d1"]);
  });

  // D2: multi-date create defaults to empty so the operator chooses explicitly
  // (an attendee is never silently bound to every date).
  it("multi → [] (explicit operator choice)", () => {
    expect(
      getDefaultAttendeeEventDateIds({ type: "multi", dateIds: ["d1", "d2"] }),
    ).toEqual([]);
  });
});

describe("validateAttendeeEventDateSelection", () => {
  it("fails only for an empty multi-date selection", () => {
    expect(
      validateAttendeeEventDateSelection(
        { type: "multi", dateIds: ["d1", "d2"] },
        [],
      ),
    ).toEqual({ ok: false, reason: "required" });
  });

  it("passes for a non-empty multi-date selection", () => {
    expect(
      validateAttendeeEventDateSelection(
        { type: "multi", dateIds: ["d1", "d2"] },
        ["d1"],
      ),
    ).toEqual({ ok: true });
  });

  it("always passes for single and none", () => {
    expect(
      validateAttendeeEventDateSelection({ type: "single", dateId: "d1" }, []),
    ).toEqual({ ok: true });
    expect(validateAttendeeEventDateSelection({ type: "none" }, [])).toEqual({
      ok: true,
    });
  });
});

describe("getDefaultCheckInDateId", () => {
  const now = new Date("2026-06-18T12:00:00Z");

  it("returns null for zero dates", () => {
    expect(getDefaultCheckInDateId({ eventDates: [], now })).toBeNull();
  });

  it("returns the only date for a single-date event", () => {
    const eventDates: CheckInDateOption[] = [
      { id: "only", startsAt: "2026-01-01T10:00:00Z" },
    ];
    expect(getDefaultCheckInDateId({ eventDates, now })).toBe("only");
  });

  it("prefers today, choosing a show day among same-day matches", () => {
    const eventDates: CheckInDateOption[] = [
      { id: "yesterday", startsAt: "2026-06-17T10:00:00Z", isShowDay: true },
      { id: "today-build", startsAt: "2026-06-18T08:00:00Z", isShowDay: false },
      { id: "today-show", startsAt: "2026-06-18T20:00:00Z", isShowDay: true },
      { id: "tomorrow", startsAt: "2026-06-19T20:00:00Z", isShowDay: true },
    ];
    expect(getDefaultCheckInDateId({ eventDates, now, timezone: "UTC" })).toBe(
      "today-show",
    );
  });

  it("falls back to the first upcoming show day", () => {
    const eventDates: CheckInDateOption[] = [
      { id: "past", startsAt: "2026-06-15T10:00:00Z", isShowDay: false },
      { id: "soon-build", startsAt: "2026-06-20T10:00:00Z", isShowDay: false },
      { id: "soon-show", startsAt: "2026-06-21T10:00:00Z", isShowDay: true },
      { id: "later-show", startsAt: "2026-06-22T10:00:00Z", isShowDay: true },
    ];
    expect(getDefaultCheckInDateId({ eventDates, now, timezone: "UTC" })).toBe(
      "soon-show",
    );
  });

  it("falls back to the first upcoming date when no upcoming show days", () => {
    const eventDates: CheckInDateOption[] = [
      { id: "past", startsAt: "2026-06-15T10:00:00Z", isShowDay: true },
      { id: "soon-a", startsAt: "2026-06-20T10:00:00Z", isShowDay: false },
      { id: "soon-b", startsAt: "2026-06-21T10:00:00Z", isShowDay: false },
    ];
    expect(getDefaultCheckInDateId({ eventDates, now, timezone: "UTC" })).toBe(
      "soon-a",
    );
  });

  it("falls back to the first event date when all are past", () => {
    const eventDates: CheckInDateOption[] = [
      { id: "first", startsAt: "2026-06-10T10:00:00Z", isShowDay: false },
      { id: "second", startsAt: "2026-06-12T10:00:00Z", isShowDay: true },
    ];
    expect(getDefaultCheckInDateId({ eventDates, now, timezone: "UTC" })).toBe(
      "first",
    );
  });

  it("uses the event timezone to decide 'today'", () => {
    // 01:00 UTC on Jun 18 is still Jun 17 in New York (UTC-4 in June).
    const earlyUtc = new Date("2026-06-18T01:00:00Z");
    const eventDates: CheckInDateOption[] = [
      { id: "jun17", startsAt: "2026-06-17T18:00:00Z", isShowDay: false },
      { id: "jun18", startsAt: "2026-06-18T18:00:00Z", isShowDay: false },
    ];
    expect(
      getDefaultCheckInDateId({
        eventDates,
        now: earlyUtc,
        timezone: "America/New_York",
      }),
    ).toBe("jun17");
  });

  it("defaults to a UTC basis when no timezone is given", () => {
    // Same instant as above, but without a timezone we compute 'today' in UTC,
    // where it is already Jun 18 → the Jun 18 date matches today.
    const earlyUtc = new Date("2026-06-18T01:00:00Z");
    const eventDates: CheckInDateOption[] = [
      { id: "jun17", startsAt: "2026-06-17T18:00:00Z", isShowDay: false },
      { id: "jun18", startsAt: "2026-06-18T18:00:00Z", isShowDay: false },
    ];
    expect(getDefaultCheckInDateId({ eventDates, now: earlyUtc })).toBe(
      "jun18",
    );
  });
});
