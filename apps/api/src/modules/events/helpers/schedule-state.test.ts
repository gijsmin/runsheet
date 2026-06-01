import { describe, expect, it } from "vitest";
import { deriveScheduleState } from "@/modules/events/helpers/schedule-state";

const now = new Date("2026-05-12T12:00:00.000Z");
const minute = 60_000;

describe("deriveScheduleState", () => {
  it("returns null for draft events even with future dates", () => {
    expect(
      deriveScheduleState({
        status: "draft",
        dates: [
          {
            startsAt: new Date(now.getTime() + 60 * minute),
            endsAt: new Date(now.getTime() + 120 * minute),
          },
        ],
        now,
      }),
    ).toBeNull();
  });

  it("returns null for archived events even with current dates", () => {
    expect(
      deriveScheduleState({
        status: "archived",
        dates: [
          {
            startsAt: new Date(now.getTime() - 30 * minute),
            endsAt: new Date(now.getTime() + 30 * minute),
          },
        ],
        now,
      }),
    ).toBeNull();
  });

  it("returns null for active events with no dates", () => {
    expect(
      deriveScheduleState({ status: "active", dates: [], now }),
    ).toBeNull();
  });

  it("returns UPCOMING when every window starts in the future", () => {
    expect(
      deriveScheduleState({
        status: "active",
        dates: [
          {
            startsAt: new Date(now.getTime() + 60 * minute),
            endsAt: new Date(now.getTime() + 120 * minute),
          },
        ],
        now,
      }),
    ).toBe("UPCOMING");
  });

  it("returns CURRENT when `now` falls strictly inside a window", () => {
    expect(
      deriveScheduleState({
        status: "active",
        dates: [
          {
            startsAt: new Date(now.getTime() - 30 * minute),
            endsAt: new Date(now.getTime() + 30 * minute),
          },
        ],
        now,
      }),
    ).toBe("CURRENT");
  });

  it("returns CURRENT when startsAt equals now", () => {
    expect(
      deriveScheduleState({
        status: "active",
        dates: [
          { startsAt: now, endsAt: new Date(now.getTime() + 60 * minute) },
        ],
        now,
      }),
    ).toBe("CURRENT");
  });

  it("returns CURRENT when endsAt equals now", () => {
    expect(
      deriveScheduleState({
        status: "active",
        dates: [
          { startsAt: new Date(now.getTime() - 60 * minute), endsAt: now },
        ],
        now,
      }),
    ).toBe("CURRENT");
  });

  it("returns PAST when every window ends before now", () => {
    expect(
      deriveScheduleState({
        status: "active",
        dates: [
          {
            startsAt: new Date(now.getTime() - 120 * minute),
            endsAt: new Date(now.getTime() - 60 * minute),
          },
        ],
        now,
      }),
    ).toBe("PAST");
  });

  it("uses min(startsAt) and max(endsAt) across multiple windows", () => {
    // Two windows: one past, one future. min start is past, max end is future,
    // and `now` sits strictly between them — overall span includes `now`.
    expect(
      deriveScheduleState({
        status: "active",
        dates: [
          {
            startsAt: new Date(now.getTime() - 120 * minute),
            endsAt: new Date(now.getTime() - 60 * minute),
          },
          {
            startsAt: new Date(now.getTime() + 60 * minute),
            endsAt: new Date(now.getTime() + 120 * minute),
          },
        ],
        now,
      }),
    ).toBe("CURRENT");
  });
});
