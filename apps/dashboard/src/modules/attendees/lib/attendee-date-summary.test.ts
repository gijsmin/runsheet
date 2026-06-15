import { describe, expect, it } from "vitest";
import {
  formatAttendeeDatesMeta,
  summarizeAttendeeDates,
} from "./attendee-date-summary";

const show = { isShowDay: true };
const build = { isShowDay: false };

describe("summarizeAttendeeDates", () => {
  it("counts attending vs total dates and show days", () => {
    const summary = summarizeAttendeeDates(
      [show, show, build, build, build, build],
      [show, show, build, build, build, build, build, build],
    );
    expect(summary).toEqual({
      attendingDates: 6,
      totalDates: 8,
      attendingShowDays: 2,
      totalShowDays: 2,
    });
  });

  it("is all-zero for empty inputs", () => {
    expect(summarizeAttendeeDates([], [])).toEqual({
      attendingDates: 0,
      totalDates: 0,
      attendingShowDays: 0,
      totalShowDays: 0,
    });
  });
});

describe("formatAttendeeDatesMeta", () => {
  it("returns null for single- or zero-date events", () => {
    expect(
      formatAttendeeDatesMeta({
        attendingDates: 1,
        totalDates: 1,
        attendingShowDays: 1,
        totalShowDays: 1,
      }),
    ).toBeNull();
    expect(
      formatAttendeeDatesMeta({
        attendingDates: 0,
        totalDates: 0,
        attendingShowDays: 0,
        totalShowDays: 0,
      }),
    ).toBeNull();
  });

  it("omits the show-days segment when the event has no show days", () => {
    expect(
      formatAttendeeDatesMeta({
        attendingDates: 3,
        totalDates: 5,
        attendingShowDays: 0,
        totalShowDays: 0,
      }),
    ).toBe("3 dates");
  });

  it("composes attending dates · show days when the event has show days", () => {
    expect(
      formatAttendeeDatesMeta({
        attendingDates: 6,
        totalDates: 17,
        attendingShowDays: 2,
        totalShowDays: 2,
      }),
    ).toBe("6 dates · 2 show days");
  });

  it("uses singular labels for a single attending date / show day", () => {
    expect(
      formatAttendeeDatesMeta({
        attendingDates: 1,
        totalDates: 4,
        attendingShowDays: 1,
        totalShowDays: 2,
      }),
    ).toBe("1 date · 1 show day");
  });
});
