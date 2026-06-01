import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import { mapSessionError } from "./session-error-map";

describe("mapSessionError", () => {
  it("maps missing sessions to the session-specific not found copy", () => {
    expect(
      mapSessionError(new AppError({ code: "NOT_FOUND", message: "Missing" })),
    ).toBe("account.sessions.errors.notFound");
  });

  it("maps unauthenticated sessions to auth copy", () => {
    expect(
      mapSessionError(
        new AppError({ code: "UNAUTHENTICATED", message: "Sign in" }),
      ),
    ).toBe("account.sessions.errors.unauthenticated");
  });

  it("maps invalid input to invalid session copy", () => {
    expect(
      mapSessionError(
        new AppError({
          code: "INVALID_INPUT",
          message: "Invalid",
          path: ["sessionId"],
        }),
      ),
    ).toBe("account.sessions.errors.invalidSession");
  });

  it("keeps rate-limit copy shared", () => {
    expect(
      mapSessionError(
        new AppError({ code: "RATE_LIMITED", message: "Too many" }),
      ),
    ).toBe("errors.rateLimited");
  });

  it("falls back to generic session copy", () => {
    expect(mapSessionError(null)).toBe("account.sessions.errors.generic");
  });
});
