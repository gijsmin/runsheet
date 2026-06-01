import { describe, expect, it } from "vitest";
import {
  eventDateWindowsOverlap,
  findOverlappingEventDateWindow,
} from "./event-dates.repo";

const windowA = {
  id: "a",
  startsAt: new Date("2026-06-01T10:00:00Z"),
  endsAt: new Date("2026-06-01T14:00:00Z"),
};

describe("eventDateWindowsOverlap", () => {
  it("returns true for identical windows", () => {
    expect(eventDateWindowsOverlap(windowA, windowA)).toBe(true);
  });

  it("returns true for interior intersections", () => {
    expect(
      eventDateWindowsOverlap(windowA, {
        startsAt: new Date("2026-06-01T12:00:00Z"),
        endsAt: new Date("2026-06-01T16:00:00Z"),
      }),
    ).toBe(true);
  });

  it("returns false for windows that only touch at the end boundary", () => {
    expect(
      eventDateWindowsOverlap(windowA, {
        startsAt: windowA.endsAt,
        endsAt: new Date("2026-06-01T16:00:00Z"),
      }),
    ).toBe(false);
  });

  it("returns false for windows that only touch at the start boundary", () => {
    expect(
      eventDateWindowsOverlap(windowA, {
        startsAt: new Date("2026-06-01T08:00:00Z"),
        endsAt: windowA.startsAt,
      }),
    ).toBe(false);
  });
});

describe("findOverlappingEventDateWindow", () => {
  it("returns null when only the excluded window overlaps", () => {
    expect(
      findOverlappingEventDateWindow({
        windows: [windowA],
        candidate: windowA,
        excludeId: windowA.id,
      }),
    ).toBeNull();
  });

  it("returns the first non-excluded overlapping window", () => {
    expect(
      findOverlappingEventDateWindow({
        windows: [
          windowA,
          {
            id: "b",
            startsAt: new Date("2026-06-01T13:00:00Z"),
            endsAt: new Date("2026-06-01T15:00:00Z"),
          },
        ],
        candidate: windowA,
        excludeId: windowA.id,
      })?.id,
    ).toBe("b");
  });
});
