import { describe, expect, it } from "vitest";
import { buildWorkspacePatch } from "./patches";

describe("buildWorkspacePatch", () => {
  it("forwards workspace default preference fields when present", () => {
    expect(
      buildWorkspacePatch({
        defaultTimezone: "Europe/Amsterdam",
        defaultLocale: "nl-NL",
        startOfWeek: "monday",
      }),
    ).toEqual({
      defaultTimezone: "Europe/Amsterdam",
      defaultLocale: "nl-NL",
      startOfWeek: "monday",
    });
  });

  it("preserves explicit null clearing values", () => {
    expect(
      buildWorkspacePatch({
        defaultTimezone: null,
        defaultLocale: null,
        startOfWeek: null,
      }),
    ).toEqual({
      defaultTimezone: null,
      defaultLocale: null,
      startOfWeek: null,
    });
  });

  it("drops undefined fields", () => {
    expect(
      buildWorkspacePatch({
        name: undefined,
        slug: undefined,
        defaultTimezone: undefined,
        defaultLocale: undefined,
        startOfWeek: undefined,
      }),
    ).toEqual({});
  });
});
