import { describe, expect, it } from "vitest";
import {
  getCancelEmailChangeInitialState,
  getCancelEmailChangeResultState,
} from "./cancel-email-change-landing-state";

describe("getCancelEmailChangeInitialState", () => {
  it("reports invalid + shouldSubmit:false when no token", () => {
    expect(getCancelEmailChangeInitialState(undefined)).toEqual({
      kind: "invalid",
      shouldSubmit: false,
    });
  });

  it("accepts a well-shaped 24-char base64url token", () => {
    const token = "A".repeat(24);
    expect(getCancelEmailChangeInitialState(token)).toEqual({
      kind: "ready",
      shouldSubmit: true,
      token,
    });
  });

  it("flags malformed tokens but still attempts submit (for parity with verify route)", () => {
    expect(getCancelEmailChangeInitialState("not-a-token")).toEqual({
      kind: "invalid",
      shouldSubmit: true,
      token: "not-a-token",
    });
  });
});

describe("getCancelEmailChangeResultState", () => {
  it("returns success when the payload reports success", () => {
    expect(
      getCancelEmailChangeResultState({ payload: { success: true } }),
    ).toEqual({ kind: "success" });
  });

  it("maps INVALID_INPUT to invalid", () => {
    expect(
      getCancelEmailChangeResultState({
        error: { code: "INVALID_INPUT", message: "" } as never,
      }),
    ).toEqual({ kind: "invalid" });
  });

  it("maps RATE_LIMITED to rateLimited", () => {
    expect(
      getCancelEmailChangeResultState({
        error: { code: "RATE_LIMITED", message: "" } as never,
      }),
    ).toEqual({ kind: "rateLimited" });
  });

  it("maps other errors to error", () => {
    expect(
      getCancelEmailChangeResultState({
        error: { code: "INTERNAL", message: "" } as never,
      }),
    ).toEqual({ kind: "error" });
  });

  it("returns loading when nothing is set", () => {
    expect(getCancelEmailChangeResultState({})).toEqual({ kind: "loading" });
  });
});
