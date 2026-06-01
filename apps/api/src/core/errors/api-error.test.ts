import { describe, expect, it } from "vitest";
import { ApiError, throwApiError } from "./api-error";

describe("ApiError", () => {
  it("stores typed code, message, details, and path", () => {
    const cause = new Error("postgres failed");
    const error = new ApiError("EMAIL_ALREADY_IN_USE", "Email exists", {
      cause,
      details: { field: "email" },
      path: ["email"],
    });

    expect(error.code).toBe("EMAIL_ALREADY_IN_USE");
    expect(error.message).toBe("Email exists");
    expect(error.cause).toBe(cause);
    expect(error.details).toEqual({ field: "email" });
    expect(error.path).toEqual(["email"]);
  });
});

describe("throwApiError", () => {
  it("throws a typed ApiError with optional path", () => {
    expect(() =>
      throwApiError("SLUG_TAKEN", "Workspace slug is already in use", {
        path: ["slug"],
      }),
    ).toThrow(ApiError);
  });
});
