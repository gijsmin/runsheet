import { CombinedError } from "urql";
import { describe, expect, it } from "vitest";
import {
  AppError,
  fromCombinedError,
  fromFetchFailure,
  fromRestResponse,
  hasUnauthenticatedGraphQLError,
  userMessage,
} from "./app-error";

const combined = (code: string, message = "boom") =>
  new CombinedError({
    graphQLErrors: [{ message, extensions: { code } } as never],
  });

describe("fromRestResponse", () => {
  it.each([
    ["UNAUTHENTICATED", "unauthenticated"],
    ["FORBIDDEN", "forbidden"],
    ["INVALID_CREDENTIALS", "validation"],
    ["INVALID_INPUT", "validation"],
    ["NOT_FOUND", "notFound"],
    ["CONFLICT", "conflict"],
    ["RATE_LIMITED", "rateLimited"],
    ["INTERNAL_SERVER_ERROR", "serverFailure"],
    ["SOME_FUTURE_CODE", "unknown"],
  ] as const)("maps %s to %s", (code, category) => {
    const error = fromRestResponse(400, {
      error: { code, message: "x" },
    });
    expect(error.category).toBe(category);
    expect(error.code).toBe(code);
  });

  it("maps the rate-limit string envelope", () => {
    const error = fromRestResponse(429, { error: "rate_limited" });
    expect(error.category).toBe("rateLimited");
  });

  it("preserves the field path", () => {
    const error = fromRestResponse(400, {
      error: { code: "INVALID_INPUT", message: "x", path: ["email"] },
    });
    expect(error.path).toEqual(["email"]);
  });
});

describe("fromFetchFailure", () => {
  it("maps aborts to timeout and everything else to offline", () => {
    const abort = new Error("aborted");
    abort.name = "AbortError";
    expect(fromFetchFailure(abort).category).toBe("timeout");
    expect(fromFetchFailure(new TypeError("net")).category).toBe("offline");
  });
});

describe("fromCombinedError", () => {
  it("maps GraphQL extension codes", () => {
    expect(fromCombinedError(combined("CONFLICT")).category).toBe("conflict");
    expect(fromCombinedError(combined("UNAUTHENTICATED")).category).toBe(
      "unauthenticated",
    );
  });

  it("maps network errors to offline", () => {
    const error = new CombinedError({
      networkError: new TypeError("Network request failed"),
    });
    expect(fromCombinedError(error).category).toBe("offline");
  });
});

describe("hasUnauthenticatedGraphQLError", () => {
  it("detects the UNAUTHENTICATED code only", () => {
    expect(hasUnauthenticatedGraphQLError(combined("UNAUTHENTICATED"))).toBe(
      true,
    );
    expect(hasUnauthenticatedGraphQLError(combined("FORBIDDEN"))).toBe(false);
  });
});

describe("userMessage", () => {
  it("gives dedicated copy for credential codes", () => {
    const error = new AppError({
      category: "validation",
      message: "raw",
      code: "INVALID_CREDENTIALS",
    });
    expect(userMessage(error)).toBe("That email or password is incorrect.");
  });

  it("covers every category", () => {
    const categories = [
      "offline",
      "poorConnection",
      "timeout",
      "unauthenticated",
      "sessionExpired",
      "forbidden",
      "validation",
      "notFound",
      "conflict",
      "rateLimited",
      "serverFailure",
      "localDbFailure",
      "migrationFailure",
      "unknown",
    ] as const;
    for (const category of categories) {
      const message = userMessage(
        new AppError({ category, message: "detail" }),
      );
      expect(message.length).toBeGreaterThan(0);
      expect(message).not.toMatch(
        /\b(server|database|payload|outbox|operation|migration|sync)\b/i,
      );
    }
  });
});
