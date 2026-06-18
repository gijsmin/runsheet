import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import {
  mapAccountError,
  mapCancelEmailChangeError,
  mapRequestEmailChangeError,
} from "./account-error-map";

describe("mapAccountError", () => {
  it("maps INVALID_INPUT on firstName to nameTooLong", () => {
    expect(
      mapAccountError(
        new AppError({
          code: "INVALID_INPUT",
          message: "x",
          path: ["firstName"],
        }),
      ),
    ).toBe("account.errors.nameTooLong");
  });

  it("maps INVALID_INPUT on lastName to nameTooLong", () => {
    expect(
      mapAccountError(
        new AppError({
          code: "INVALID_INPUT",
          message: "x",
          path: ["lastName"],
        }),
      ),
    ).toBe("account.errors.nameTooLong");
  });

  it("maps INVALID_INPUT on timezone to timezoneInvalid", () => {
    expect(
      mapAccountError(
        new AppError({
          code: "INVALID_INPUT",
          message: "x",
          path: ["timezone"],
        }),
      ),
    ).toBe("account.errors.timezoneInvalid");
  });

  it("falls back to generic for unknown field paths", () => {
    expect(
      mapAccountError(
        new AppError({ code: "INVALID_INPUT", message: "x", path: ["other"] }),
      ),
    ).toBe("account.errors.generic");
  });

  it("falls back to generic for non-INVALID_INPUT codes", () => {
    expect(
      mapAccountError(
        new AppError({ code: "INTERNAL_SERVER_ERROR", message: "x" }),
      ),
    ).toBe("account.errors.generic");
  });

  it("returns generic for null", () => {
    expect(mapAccountError(null)).toBe("account.errors.generic");
  });
});

describe("mapRequestEmailChangeError", () => {
  it("routes EMAIL_ALREADY_IN_USE to newEmail/emailTaken (wire code, not the spec label EMAIL_TAKEN)", () => {
    expect(
      mapRequestEmailChangeError(
        new AppError({ code: "EMAIL_ALREADY_IN_USE", message: "x" }),
      ),
    ).toEqual({
      field: "newEmail",
      messageKey: "account.profile.email.change.errors.emailTaken",
    });
  });

  it("routes RATE_LIMITED to root/rateLimited", () => {
    expect(
      mapRequestEmailChangeError(
        new AppError({ code: "RATE_LIMITED", message: "x" }),
      ),
    ).toEqual({
      field: "root",
      messageKey: "account.profile.email.change.errors.rateLimited",
    });
  });

  it("routes UNAUTHENTICATED to root/unauthenticated", () => {
    expect(
      mapRequestEmailChangeError(
        new AppError({ code: "UNAUTHENTICATED", message: "x" }),
      ),
    ).toEqual({
      field: "root",
      messageKey: "account.profile.email.change.errors.unauthenticated",
    });
  });

  it("routes INVALID_INPUT on newEmail with details.code EMAIL_UNCHANGED to sameAsCurrent", () => {
    expect(
      mapRequestEmailChangeError(
        new AppError({
          code: "INVALID_INPUT",
          message: "copy that must not be matched",
          path: ["newEmail"],
          details: { code: "EMAIL_UNCHANGED" },
        }),
      ),
    ).toEqual({
      field: "newEmail",
      messageKey: "account.profile.email.change.errors.sameAsCurrent",
    });
  });

  it("routes INVALID_INPUT on newEmail without that detail code to invalidEmail", () => {
    expect(
      mapRequestEmailChangeError(
        new AppError({
          code: "INVALID_INPUT",
          message: "Invalid email",
          path: ["newEmail"],
        }),
      ),
    ).toEqual({
      field: "newEmail",
      messageKey: "account.profile.email.change.errors.invalidEmail",
    });
  });

  it("falls back to root/generic for unknown codes and for null", () => {
    expect(
      mapRequestEmailChangeError(
        new AppError({ code: "INTERNAL_SERVER_ERROR", message: "x" }),
      ),
    ).toEqual({
      field: "root",
      messageKey: "account.profile.email.change.errors.generic",
    });
    expect(mapRequestEmailChangeError(null)).toEqual({
      field: "root",
      messageKey: "account.profile.email.change.errors.generic",
    });
  });
});

describe("mapCancelEmailChangeError", () => {
  it("returns rateLimited for RATE_LIMITED", () => {
    expect(
      mapCancelEmailChangeError(
        new AppError({ code: "RATE_LIMITED", message: "x" }),
      ),
    ).toBe("account.profile.email.change.errors.rateLimited");
  });

  it("returns cancelGeneric for other errors and null", () => {
    expect(
      mapCancelEmailChangeError(
        new AppError({ code: "INTERNAL_SERVER_ERROR", message: "x" }),
      ),
    ).toBe("account.profile.email.change.errors.cancelGeneric");
    expect(mapCancelEmailChangeError(null)).toBe(
      "account.profile.email.change.errors.cancelGeneric",
    );
  });
});
