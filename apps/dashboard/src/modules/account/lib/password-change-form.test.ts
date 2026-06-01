import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import {
  buildChangePasswordInput,
  defaultChangePasswordValues,
  mapChangePasswordError,
  validateChangePasswordDraft,
} from "./password-change-form";

describe("defaultChangePasswordValues", () => {
  it("defaults the other-devices checkbox to checked", () => {
    expect(defaultChangePasswordValues()).toEqual({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
      signOutOtherSessions: true,
    });
  });
});

describe("validateChangePasswordDraft", () => {
  it("requires the current password", () => {
    expect(
      validateChangePasswordDraft({
        currentPassword: "",
        newPassword: "Password123",
        confirmPassword: "Password123",
        signOutOtherSessions: true,
      }),
    ).toEqual({
      success: false,
      field: "currentPassword",
      messageKey: "account.password.errors.currentRequired",
    });
  });

  it("rejects matching current and new passwords", () => {
    expect(
      validateChangePasswordDraft({
        currentPassword: "Password123",
        newPassword: "Password123",
        confirmPassword: "Password123",
        signOutOtherSessions: true,
      }),
    ).toEqual({
      success: false,
      field: "newPassword",
      messageKey: "account.password.errors.samePassword",
    });
  });

  it("rejects weak new passwords and mismatched confirmation", () => {
    expect(
      validateChangePasswordDraft({
        currentPassword: "Password123",
        newPassword: "abcdefgh",
        confirmPassword: "abcdefghi",
        signOutOtherSessions: true,
      }),
    ).toEqual({
      success: false,
      field: "newPassword",
      messageKey: "account.password.errors.passwordStrength",
    });
  });
});

describe("buildChangePasswordInput", () => {
  it("passes through the checkbox value even though the final backend behavior always keeps the current session and revokes others", () => {
    expect(
      buildChangePasswordInput({
        currentPassword: "Password123",
        newPassword: "Changed123",
        confirmPassword: "Changed123",
        signOutOtherSessions: false,
      }),
    ).toEqual({
      currentPassword: "Password123",
      newPassword: "Changed123",
      signOutOtherSessions: false,
    });
  });
});

describe("mapChangePasswordError", () => {
  it("maps wrong-current-password errors to the current password field", () => {
    expect(
      mapChangePasswordError(
        new AppError({
          code: "INVALID_CREDENTIALS",
          message: "Wrong password",
        }),
      ),
    ).toEqual({
      field: "currentPassword",
      messageKey: "account.password.errors.currentIncorrect",
    });
  });

  it("maps no-password-identity errors to a form-level message", () => {
    expect(
      mapChangePasswordError(
        new AppError({ code: "INVALID_INPUT", message: "Invalid input" }),
      ),
    ).toEqual({
      field: "root",
      messageKey: "account.password.errors.noPasswordIdentity",
    });
  });
});
