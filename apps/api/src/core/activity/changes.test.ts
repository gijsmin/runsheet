import { describe, expect, it } from "vitest";
import { diffFields } from "./changes";

type WorkspacePreferenceShape = {
  defaultTimezone: string | null;
  defaultLocale: string | null;
  startOfWeek: string | null;
};

describe("diffFields", () => {
  it("diffs workspace default preference value changes", () => {
    expect(
      diffFields<WorkspacePreferenceShape>(
        {
          defaultTimezone: null,
          defaultLocale: "en-US",
          startOfWeek: "sunday",
        },
        {
          defaultTimezone: "Europe/Amsterdam",
          defaultLocale: null,
          startOfWeek: "monday",
        },
      ),
    ).toEqual({
      defaultTimezone: { from: null, to: "Europe/Amsterdam" },
      defaultLocale: { from: "en-US", to: null },
      startOfWeek: { from: "sunday", to: "monday" },
    });
  });

  it("omits unchanged workspace default preference fields", () => {
    expect(
      diffFields<WorkspacePreferenceShape>(
        {
          defaultTimezone: "Europe/Amsterdam",
          defaultLocale: null,
          startOfWeek: null,
        },
        {
          defaultTimezone: "Europe/Amsterdam",
          defaultLocale: null,
          startOfWeek: null,
        },
      ),
    ).toEqual({});
  });

  it("compares Date values by timestamp", () => {
    const at = new Date("2026-01-01T12:00:00.000Z");

    expect(
      diffFields(
        { updatedAt: at },
        { updatedAt: new Date("2026-01-01T12:00:00.000Z") },
      ),
    ).toEqual({});
    expect(
      diffFields(
        { updatedAt: at },
        { updatedAt: new Date("2026-01-01T12:00:01.000Z") },
      ),
    ).toEqual({
      updatedAt: {
        from: at,
        to: new Date("2026-01-01T12:00:01.000Z"),
      },
    });
  });
});
