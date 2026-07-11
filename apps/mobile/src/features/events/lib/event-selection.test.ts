import { describe, expect, it } from "vitest";
import type { LocalEvent } from "../event.types";
import { resolveDefaultEventId } from "./event-selection";

const event = (overrides: Partial<LocalEvent>): LocalEvent => ({
  id: "ev-x",
  workspaceId: "ws-1",
  slug: "x",
  name: "X",
  timezone: "Europe/Amsterdam",
  status: "ACTIVE",
  scheduleState: null,
  firstStartsAt: null,
  permissions: [],
  lastSyncAt: null,
  ...overrides,
});

describe("resolveDefaultEventId", () => {
  it("prefers the currently running event", () => {
    const events = [
      event({
        id: "up",
        scheduleState: "UPCOMING",
        firstStartsAt: "2026-08-01",
      }),
      event({ id: "cur", scheduleState: "CURRENT" }),
    ];
    expect(resolveDefaultEventId(events)).toBe("cur");
  });

  it("falls back to the nearest upcoming event by first start", () => {
    const events = [
      event({
        id: "later",
        scheduleState: "UPCOMING",
        firstStartsAt: "2026-09-01",
      }),
      event({
        id: "sooner",
        scheduleState: "UPCOMING",
        firstStartsAt: "2026-08-01",
      }),
      event({ id: "past", scheduleState: "PAST", firstStartsAt: "2026-01-01" }),
    ];
    expect(resolveDefaultEventId(events)).toBe("sooner");
  });

  it("returns null when nothing is current or upcoming", () => {
    expect(
      resolveDefaultEventId([event({ scheduleState: "PAST" })]),
    ).toBeNull();
    expect(resolveDefaultEventId([])).toBeNull();
  });
});
