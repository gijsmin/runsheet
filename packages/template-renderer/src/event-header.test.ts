import { describe, expect, it } from "vitest";
import { formatEventHeaderDateLabel } from "./event-header";

describe("formatEventHeaderDateLabel", () => {
  it("formats only show days as a compact range", () => {
    expect(
      formatEventHeaderDateLabel(
        [
          { startsAt: "2026-05-10T08:00:00.000Z", isShowDay: false },
          { startsAt: "2026-05-16T10:00:00.000Z", isShowDay: true },
          { startsAt: "2026-05-17T10:00:00.000Z", isShowDay: true },
          { startsAt: "2026-05-22T08:00:00.000Z", isShowDay: false },
        ],
        "Europe/Amsterdam",
      ),
    ).toBe("16-17 May 2026");
  });

  it("returns null when an event has no show days", () => {
    expect(
      formatEventHeaderDateLabel(
        [{ startsAt: "2026-05-10T08:00:00.000Z", isShowDay: false }],
        "Europe/Amsterdam",
      ),
    ).toBeNull();
  });
});
