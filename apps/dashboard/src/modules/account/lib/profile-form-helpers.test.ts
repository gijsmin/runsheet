import { describe, expect, it } from "vitest";
import type { Viewer } from "@/modules/account/api/use-viewer";
import type { ProfileFormValues } from "@/modules/account/hooks/use-profile-form";
import {
  buildProfileUpdateInput,
  isEmailDirty,
  normalizeNullableText,
} from "./profile-form-helpers";

const baseViewer = {
  email: "ellen.maas@runsheet.events",
} as unknown as Viewer;

const baseValues: ProfileFormValues = {
  firstName: "Ellen",
  lastName: "Maas",
  email: "ellen.maas@runsheet.events",
  language: "EN",
  timezone: "Europe/Amsterdam",
};

describe("normalizeNullableText", () => {
  it("returns trimmed text when non-empty", () => {
    expect(normalizeNullableText("  Ellen ")).toBe("Ellen");
  });

  it("returns null for an empty string", () => {
    expect(normalizeNullableText("")).toBeNull();
  });

  it("returns null for whitespace-only input", () => {
    expect(normalizeNullableText("   \t\n")).toBeNull();
  });
});

describe("buildProfileUpdateInput", () => {
  it("returns an empty input when no fields are dirty", () => {
    expect(buildProfileUpdateInput(baseValues, {})).toEqual({});
  });

  it("only includes fields marked dirty with strict true", () => {
    const dirty = { firstName: true, lastName: false as unknown as true };
    expect(buildProfileUpdateInput(baseValues, dirty)).toEqual({
      firstName: "Ellen",
    });
  });

  it("converts empty/whitespace firstName/lastName/timezone to null", () => {
    const values: ProfileFormValues = {
      ...baseValues,
      firstName: "   ",
      lastName: "",
      timezone: "  ",
    };
    expect(
      buildProfileUpdateInput(values, {
        firstName: true,
        lastName: true,
        timezone: true,
      }),
    ).toEqual({
      firstName: null,
      lastName: null,
      timezone: null,
    });
  });

  it("passes language through verbatim", () => {
    expect(buildProfileUpdateInput(baseValues, { language: true })).toEqual({
      language: "EN",
    });
  });

  it("never includes email in the update input", () => {
    const dirty = {
      firstName: true,
      lastName: true,
      language: true,
      timezone: true,
    };
    const input = buildProfileUpdateInput(baseValues, dirty);
    expect("email" in input).toBe(false);
  });
});

describe("isEmailDirty", () => {
  it("returns false when emails are identical", () => {
    expect(isEmailDirty(baseValues, baseViewer)).toBe(false);
  });

  it("returns false for trimmed/case-only diffs", () => {
    const values: ProfileFormValues = {
      ...baseValues,
      email: "  Ellen.Maas@Runsheet.Events  ",
    };
    expect(isEmailDirty(values, baseViewer)).toBe(false);
  });

  it("returns true when the email actually changes", () => {
    const values: ProfileFormValues = {
      ...baseValues,
      email: "ellen.maas@runsheet.eventss",
    };
    expect(isEmailDirty(values, baseViewer)).toBe(true);
  });
});
