import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { assertValidWorkspaceTimezone } from "./timezone";

describe("assertValidWorkspaceTimezone", () => {
  it.each([
    "Europe/Amsterdam",
    "UTC",
    "America/Los_Angeles",
  ])("accepts %s", (timezone) => {
    expect(() => assertValidWorkspaceTimezone(timezone)).not.toThrow();
  });

  it.each(["Mars/Olympus_Mons", "", "   "])("rejects %s", (timezone) => {
    expect(() => assertValidWorkspaceTimezone(timezone)).toThrow(ApiError);

    try {
      assertValidWorkspaceTimezone(timezone);
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).code).toBe("INVALID_TIMEZONE");
      expect((err as ApiError).path).toEqual(["defaultTimezone"]);
    }
  });
});
