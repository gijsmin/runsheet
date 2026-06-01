import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import {
  getConfirmEmailChangeResultState,
  getVerifyEmailCta,
  getVerifyEmailInitialState,
  getVerifyEmailResultState,
} from "./verify-email-landing-state";

const validToken = "A".repeat(24);
const validEmailChangeToken = "B".repeat(24);

describe("verify email landing state", () => {
  it("treats missing tokens as invalid without submitting", () => {
    expect(getVerifyEmailInitialState(undefined)).toEqual({
      kind: "invalid",
      shouldSubmit: false,
    });
  });

  it("submits present malformed tokens so backend validation and throttling apply", () => {
    expect(getVerifyEmailInitialState("not-valid")).toEqual({
      kind: "invalid",
      shouldSubmit: true,
      token: "not-valid",
    });
  });

  it("accepts valid-looking tokens for submission", () => {
    expect(getVerifyEmailInitialState(validToken)).toEqual({
      kind: "ready",
      shouldSubmit: true,
      token: validToken,
    });
  });

  it("maps nullable user success without inferring account data", () => {
    expect(
      getVerifyEmailResultState({
        payload: { success: true, user: null },
      }),
    ).toEqual({ kind: "success", hasUser: false });

    expect(
      getVerifyEmailResultState({
        payload: {
          success: true,
          user: { id: "user-1" },
        },
      }),
    ).toEqual({ kind: "success", hasUser: true });
  });

  it("maps invalid links, rate limits, and transient errors", () => {
    expect(
      getVerifyEmailResultState({
        error: new AppError({
          code: "INVALID_INPUT",
          message: "Invalid",
        }),
      }),
    ).toEqual({ kind: "invalid" });

    expect(
      getVerifyEmailResultState({
        error: new AppError({
          code: "RATE_LIMITED",
          message: "Rate limited",
        }),
      }),
    ).toEqual({ kind: "rateLimited" });

    expect(
      getVerifyEmailResultState({
        error: new AppError({
          code: "NETWORK_ERROR",
          message: "Network",
        }),
      }),
    ).toEqual({ kind: "error" });
  });

  it("selects signed-in and anonymous CTA destinations", () => {
    expect(getVerifyEmailCta({ kind: "success" }, true)).toEqual({
      type: "link",
      to: "/workspaces",
    });
    expect(getVerifyEmailCta({ kind: "success" }, false)).toEqual({
      type: "link",
      to: "/login",
    });
    expect(getVerifyEmailCta({ kind: "invalid" }, true)).toEqual({
      type: "href",
      href: "/workspaces?account=profile",
    });
    expect(getVerifyEmailCta({ kind: "invalid" }, false)).toEqual({
      type: "link",
      to: "/login",
    });
  });

  it("uses the email-change token pattern (24 chars) when intent=email_change", () => {
    expect(
      getVerifyEmailInitialState(validEmailChangeToken, "email_change"),
    ).toEqual({
      kind: "ready",
      shouldSubmit: true,
      token: validEmailChangeToken,
    });
    const longVerificationToken = "A".repeat(25);
    expect(
      getVerifyEmailInitialState(longVerificationToken, "email_change"),
    ).toEqual({
      kind: "invalid",
      shouldSubmit: true,
      token: longVerificationToken,
    });
  });

  it("always routes email-change success to /login regardless of signed-in state", () => {
    expect(
      getVerifyEmailCta({ kind: "success" }, true, "email_change"),
    ).toEqual({ type: "link", to: "/login" });
    expect(
      getVerifyEmailCta({ kind: "success" }, false, "email_change"),
    ).toEqual({ type: "link", to: "/login" });
  });
});

describe("getConfirmEmailChangeResultState", () => {
  it("maps a user payload to success", () => {
    expect(
      getConfirmEmailChangeResultState({
        payload: { user: { id: "usr_1" } },
      }),
    ).toEqual({ kind: "success", hasUser: false });
  });

  it("maps INVALID_INPUT and EMAIL_ALREADY_IN_USE to invalid", () => {
    expect(
      getConfirmEmailChangeResultState({
        error: new AppError({ code: "INVALID_INPUT", message: "x" }),
      }),
    ).toEqual({ kind: "invalid" });
    expect(
      getConfirmEmailChangeResultState({
        error: new AppError({ code: "EMAIL_ALREADY_IN_USE", message: "x" }),
      }),
    ).toEqual({ kind: "invalid" });
  });

  it("maps RATE_LIMITED to rateLimited", () => {
    expect(
      getConfirmEmailChangeResultState({
        error: new AppError({ code: "RATE_LIMITED", message: "x" }),
      }),
    ).toEqual({ kind: "rateLimited" });
  });

  it("maps any other error to error and a bare payload-less call to loading", () => {
    expect(
      getConfirmEmailChangeResultState({
        error: new AppError({ code: "NETWORK_ERROR", message: "x" }),
      }),
    ).toEqual({ kind: "error" });
    expect(getConfirmEmailChangeResultState({})).toEqual({ kind: "loading" });
  });
});
