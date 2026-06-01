import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import {
  canResendForgotPassword,
  mapPasswordResetError,
  validateForgotPasswordDraft,
  validateResetPasswordDraft,
} from "./password-reset-form";

describe("validateForgotPasswordDraft", () => {
  it("accepts valid email addresses", () => {
    expect(validateForgotPasswordDraft({ email: "user@example.com" })).toEqual({
      success: true,
      email: "user@example.com",
    });
  });

  it("rejects invalid email addresses", () => {
    expect(validateForgotPasswordDraft({ email: "not-email" })).toEqual({
      success: false,
      field: "email",
      messageKey: "auth.forgotPassword.invalidEmail",
    });
  });
});

describe("canResendForgotPassword", () => {
  it("suppresses resubmission for about sixty seconds", () => {
    const sentAt = new Date("2026-05-19T10:00:00.000Z").getTime();

    expect(canResendForgotPassword(sentAt, sentAt + 59_999)).toEqual({
      allowed: false,
      remainingSeconds: 1,
    });
    expect(canResendForgotPassword(sentAt, sentAt + 60_000)).toEqual({
      allowed: true,
      remainingSeconds: 0,
    });
  });
});

describe("validateResetPasswordDraft", () => {
  it("rejects missing tokens before validating passwords", () => {
    expect(
      validateResetPasswordDraft({
        token: "",
        newPassword: "Password123",
        confirmPassword: "Password123",
      }),
    ).toEqual({
      success: false,
      field: "token",
      messageKey: "auth.resetPassword.errors.missingToken",
    });
  });

  it("rejects mismatched confirmation", () => {
    expect(
      validateResetPasswordDraft({
        token: "token",
        newPassword: "Password123",
        confirmPassword: "Password124",
      }),
    ).toEqual({
      success: false,
      field: "confirmPassword",
      messageKey: "auth.resetPassword.passwordsMustMatch",
    });
  });

  it("rejects weak passwords", () => {
    expect(
      validateResetPasswordDraft({
        token: "token",
        newPassword: "abcdefgh",
        confirmPassword: "abcdefgh",
      }),
    ).toEqual({
      success: false,
      field: "newPassword",
      messageKey: "auth.resetPassword.errors.passwordStrength",
    });
  });
});

describe("mapPasswordResetError", () => {
  it("maps rate limits to inline copy", () => {
    expect(
      mapPasswordResetError(
        new AppError({ code: "RATE_LIMITED", message: "Rate limited" }),
      ),
    ).toBe("auth.forgotPassword.errors.rateLimited");
  });

  it("maps invalid reset links to a generic link error", () => {
    expect(
      mapPasswordResetError(
        new AppError({ code: "INVALID_INPUT", message: "Invalid input" }),
      ),
    ).toBe("auth.resetPassword.errors.invalidLink");
  });
});
