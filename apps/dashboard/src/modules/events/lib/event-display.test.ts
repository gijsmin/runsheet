import { describe, expect, it } from "vitest";
import type { EventsIndexEvent } from "@/modules/events/api/use-events-index-query";
import {
  deriveEventInitials,
  formatEventDate,
  formatEventTime,
  getEventStatusDisplay,
  sameCalendarDay,
} from "@/modules/events/lib/event-display";

const eventLike = (partial: Partial<EventsIndexEvent>): EventsIndexEvent =>
  partial as EventsIndexEvent;

describe("getEventStatusDisplay", () => {
  it("returns archived display when status is ARCHIVED regardless of schedule state", () => {
    const result = getEventStatusDisplay(
      eventLike({ status: "ARCHIVED", scheduleState: "UPCOMING" }),
    );
    expect(result.labelKey).toBe("events.status.archived");
    expect(result.dotClassName).toBe("bg-muted-foreground");
  });

  it("returns draft display when status is DRAFT", () => {
    const result = getEventStatusDisplay(eventLike({ status: "DRAFT" }));
    expect(result.labelKey).toBe("events.status.draft");
  });

  it("returns upcoming display for active events with UPCOMING schedule state", () => {
    const result = getEventStatusDisplay(
      eventLike({ status: "ACTIVE", scheduleState: "UPCOMING" }),
    );
    expect(result.labelKey).toBe("events.status.upcoming");
    expect(result.dotClassName).toBe("bg-brand");
  });

  it("returns past display for active events with PAST schedule state", () => {
    const result = getEventStatusDisplay(
      eventLike({ status: "ACTIVE", scheduleState: "PAST" }),
    );
    expect(result.labelKey).toBe("events.status.past");
  });

  it("returns active display for active events with CURRENT schedule state", () => {
    const result = getEventStatusDisplay(
      eventLike({ status: "ACTIVE", scheduleState: "CURRENT" }),
    );
    expect(result.labelKey).toBe("events.status.active");
    expect(result.dotClassName).toBe("bg-status-green");
  });
});

describe("sameCalendarDay", () => {
  it("returns true for two dates inside the same UTC day", () => {
    expect(
      sameCalendarDay(
        new Date("2026-05-15T01:00:00Z"),
        new Date("2026-05-15T23:00:00Z"),
        "UTC",
      ),
    ).toBe(true);
  });

  it("returns false when the dates fall on different calendar days in the timezone", () => {
    expect(
      sameCalendarDay(
        new Date("2026-05-15T23:00:00Z"),
        new Date("2026-05-16T01:00:00Z"),
        "UTC",
      ),
    ).toBe(false);
  });

  it("respects the supplied timezone when classifying day boundaries", () => {
    // 2026-05-15T23:00:00Z is 2026-05-16T01:00:00+02:00 in Amsterdam
    // 2026-05-16T01:00:00Z is 2026-05-16T03:00:00+02:00 in Amsterdam
    expect(
      sameCalendarDay(
        new Date("2026-05-15T23:00:00Z"),
        new Date("2026-05-16T01:00:00Z"),
        "Europe/Amsterdam",
      ),
    ).toBe(true);
  });
});

describe("formatEventDate", () => {
  it("formats with weekday, month, day in the requested timezone", () => {
    expect(formatEventDate(new Date("2026-05-15T12:00:00Z"), "UTC")).toMatch(
      /Fri, May 15/,
    );
  });
});

describe("formatEventTime", () => {
  it("renders 24-hour time in the requested timezone", () => {
    expect(formatEventTime(new Date("2026-05-15T13:30:00Z"), "UTC")).toBe(
      "13:30",
    );
  });
});

describe("deriveEventInitials", () => {
  it("returns the first letter of each of the first two words, uppercase", () => {
    expect(deriveEventInitials("Northside Festival")).toBe("NF");
    expect(deriveEventInitials("Big Five Conference")).toBe("BF");
  });

  it("returns the first two letters when given a single word", () => {
    expect(deriveEventInitials("Northside")).toBe("NO");
  });

  it("falls back to ? for empty input", () => {
    expect(deriveEventInitials("")).toBe("?");
    expect(deriveEventInitials("   ")).toBe("?");
  });
});
