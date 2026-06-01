import { describe, expect, it } from "vitest";
import { validateVerifyEmailSearch } from "./verify-email";

describe("validateVerifyEmailSearch", () => {
  it("returns an empty object when no params are set", () => {
    expect(validateVerifyEmailSearch({})).toEqual({});
  });

  it("preserves a string token", () => {
    expect(validateVerifyEmailSearch({ token: "abc" })).toEqual({
      token: "abc",
    });
  });

  it("accepts intent=email_change", () => {
    expect(
      validateVerifyEmailSearch({ token: "abc", intent: "email_change" }),
    ).toEqual({ token: "abc", intent: "email_change" });
  });

  it("drops an unknown intent value (no throw)", () => {
    expect(
      validateVerifyEmailSearch({ token: "abc", intent: "bogus" }),
    ).toEqual({ token: "abc" });
  });

  it("supports intent without token (still valid for unit test)", () => {
    expect(validateVerifyEmailSearch({ intent: "email_change" })).toEqual({
      intent: "email_change",
    });
  });

  it("ignores non-string token values", () => {
    expect(validateVerifyEmailSearch({ token: 42 })).toEqual({});
  });
});
