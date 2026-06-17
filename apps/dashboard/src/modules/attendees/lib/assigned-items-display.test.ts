import { describe, expect, it } from "vitest";
import {
  formatAssignerName,
  toEventDateOption,
} from "@/modules/attendees/lib/assigned-items-display";

describe("toEventDateOption", () => {
  // 2026-06-19 is a Friday; 2026-06-20 a Saturday (UTC noon avoids tz edges).
  it("derives a weekday + day label for a plain dated entry", () => {
    const option = toEventDateOption(
      { id: "d1", startsAt: "2026-06-19T12:00:00.000Z", isShowDay: true },
      "America/New_York",
    );
    expect(option.weekday).toBe("FRI");
    expect(option.dayLabel).toBe("19 Jun");
    expect(option.isShowDay).toBe(true);
  });

  it("keeps the weekday for a named date and uses the name as the day label", () => {
    const option = toEventDateOption(
      {
        id: "d2",
        name: "Show Day 1",
        startsAt: "2026-06-20T12:00:00.000Z",
      },
      "America/New_York",
    );
    expect(option.weekday).toBe("SAT");
    expect(option.dayLabel).toBe("Show Day 1");
    expect(option.label).toBe("Show Day 1");
    expect(option.isShowDay).toBe(false);
  });
});

describe("formatAssignerName", () => {
  it("formats first name + last initial", () => {
    expect(formatAssignerName({ firstName: "Jules", lastName: "Renard" })).toBe(
      "Jules R.",
    );
  });

  it("falls back to the first name when there is no last name", () => {
    expect(formatAssignerName({ firstName: "Jules", lastName: null })).toBe(
      "Jules",
    );
    expect(formatAssignerName({ firstName: "Jules" })).toBe("Jules");
  });

  it("returns null when no usable name is present (never invents one)", () => {
    expect(formatAssignerName(null)).toBeNull();
    expect(formatAssignerName(undefined)).toBeNull();
    expect(
      formatAssignerName({ firstName: null, lastName: "Renard" }),
    ).toBeNull();
    expect(formatAssignerName({ firstName: "  ", lastName: "  " })).toBeNull();
  });

  it("uppercases the last initial regardless of input case", () => {
    expect(formatAssignerName({ firstName: "ada", lastName: "lovelace" })).toBe(
      "ada L.",
    );
  });
});
