import { describe, expect, it } from "vitest";
import {
  changePasswordInputSchema,
  loginInputSchema,
  newPasswordSchema,
  resetPasswordInputSchema,
  updateMeInputSchema,
} from "./auth";

describe("auth validation schemas", () => {
  it("normalizes login email and accepts any non-empty password", () => {
    expect(
      loginInputSchema.parse({
        email: "  Alex@Example.COM  ",
        password: "legacy",
      }),
    ).toEqual({
      email: "alex@example.com",
      password: "legacy",
    });
  });

  it("enforces the shared new-password policy", () => {
    expect(newPasswordSchema.safeParse("abc12345").success).toBe(true);
    expect(newPasswordSchema.safeParse("abcdefgh").success).toBe(false);
    expect(newPasswordSchema.safeParse("12345678").success).toBe(false);
  });

  it("validates reset tokens and change-password differences", () => {
    expect(
      resetPasswordInputSchema.safeParse({
        token: "A".repeat(24),
        newPassword: "Password123",
      }).success,
    ).toBe(true);
    expect(
      resetPasswordInputSchema.safeParse({
        token: "A".repeat(23),
        newPassword: "Password123",
      }).success,
    ).toBe(false);

    const result = changePasswordInputSchema.safeParse({
      currentPassword: "Password123",
      newPassword: "Password123",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["newPassword"]);
  });

  it("trims profile updates and clears blank nullable fields", () => {
    expect(
      updateMeInputSchema.parse({
        firstName: " Alex ",
        lastName: "   ",
        timezone: " Europe/Amsterdam ",
      }),
    ).toEqual({
      firstName: "Alex",
      lastName: null,
      timezone: "Europe/Amsterdam",
    });
  });
});
