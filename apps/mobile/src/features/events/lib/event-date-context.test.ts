import { describe, expect, it } from "vitest";
import {
  eventDateLabel,
  isEventDateToday,
  resolveDefaultEventDateId,
} from "./event-date-context";

const date = (id: string, startsAt: string, endsAt: string, name?: string) => ({
  id,
  startsAt,
  endsAt,
  name: name ?? null,
});

const TZ = "Europe/Brussels";

describe("isEventDateToday", () => {
  it("matches while now sits inside the date window", () => {
    const d = date("d1", "2026-07-12T06:00:00Z", "2026-07-12T22:00:00Z");
    expect(isEventDateToday(d, TZ, new Date("2026-07-12T12:00:00Z"))).toBe(
      true,
    );
  });

  it("matches a show night that started yesterday but is still running", () => {
    const d = date("d1", "2026-07-12T18:00:00Z", "2026-07-13T04:00:00Z");
    expect(isEventDateToday(d, TZ, new Date("2026-07-13T01:00:00Z"))).toBe(
      true,
    );
  });

  it("compares calendar days in the event timezone, not UTC", () => {
    // 23:30 UTC on the 11th is already the 12th in Brussels (UTC+2 in July).
    const d = date("d1", "2026-07-12T07:00:00Z", "2026-07-12T15:00:00Z");
    expect(isEventDateToday(d, TZ, new Date("2026-07-11T23:30:00Z"))).toBe(
      true,
    );
    expect(isEventDateToday(d, TZ, new Date("2026-07-11T12:00:00Z"))).toBe(
      false,
    );
  });
});

describe("resolveDefaultEventDateId", () => {
  const dates = [
    date("past", "2026-07-10T06:00:00Z", "2026-07-10T22:00:00Z"),
    date("today", "2026-07-12T06:00:00Z", "2026-07-12T22:00:00Z"),
    date("next", "2026-07-13T06:00:00Z", "2026-07-13T22:00:00Z"),
  ];

  it("prefers the date happening now", () => {
    expect(
      resolveDefaultEventDateId(dates, TZ, new Date("2026-07-12T12:00:00Z")),
    ).toBe("today");
  });

  it("falls back to the next upcoming date", () => {
    expect(
      resolveDefaultEventDateId(dates, TZ, new Date("2026-07-11T12:00:00Z")),
    ).toBe("today");
    expect(
      resolveDefaultEventDateId(
        [
          dates[0] as (typeof dates)[number],
          dates[2] as (typeof dates)[number],
        ],
        TZ,
        new Date("2026-07-11T12:00:00Z"),
      ),
    ).toBe("next");
  });

  it("falls back to the first date once everything is past", () => {
    expect(
      resolveDefaultEventDateId(dates, TZ, new Date("2026-08-01T12:00:00Z")),
    ).toBe("past");
  });

  it("returns null for an event with zero dates", () => {
    expect(resolveDefaultEventDateId([], TZ, new Date())).toBeNull();
  });
});

describe("eventDateLabel", () => {
  it("prefers the internal name", () => {
    expect(
      eventDateLabel(
        date("d", "2026-07-12T06:00:00Z", "2026-07-12T22:00:00Z", "Show Day 1"),
        TZ,
      ),
    ).toBe("Show Day 1");
  });

  it("formats the day in the event timezone without a name", () => {
    expect(
      eventDateLabel(
        date("d", "2026-07-12T06:00:00Z", "2026-07-12T22:00:00Z"),
        TZ,
      ),
    ).toBe("Sun, Jul 12");
  });
});
