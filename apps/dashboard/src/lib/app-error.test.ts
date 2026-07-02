import { CombinedError } from "urql";
import { describe, expect, it } from "vitest";
import {
  AppError,
  coerceAppError,
  getAppErrorDescriptionKey,
  getAppErrorDetailCode,
  getSafeAppErrorMessageKey,
  hasUnauthenticatedGraphQLError,
  isCsrfValidationFailedGraphQLError,
  isUnauthenticatedGraphQLError,
} from "@/lib/app-error";

describe("getSafeAppErrorMessageKey", () => {
  it("maps common backend errors to safe user-facing copy", () => {
    expect(
      getSafeAppErrorMessageKey(
        new AppError({
          code: "FORBIDDEN",
          message: "workspace abc is outside tenant xyz",
        }),
      ),
    ).toBe("errors.forbidden");

    expect(
      getSafeAppErrorMessageKey(
        new AppError({
          code: "NETWORK_ERROR",
          message: "fetch failed: ECONNREFUSED 127.0.0.1:4000",
        }),
      ),
    ).toBe("errors.network");
  });

  it("keeps raw diagnostic text out of the fallback path", () => {
    expect(
      getSafeAppErrorMessageKey(
        new AppError({
          code: "UNKNOWN",
          message: "select * from secrets failed",
        }),
      ),
    ).toBe("errors.generic");
  });

  it("coerces urql errors before mapping safe copy", () => {
    const error = coerceAppError(
      new CombinedError({
        graphQLErrors: [
          {
            message: "workspace id does not belong to this user",
            extensions: { code: "FORBIDDEN" },
          },
        ],
      }),
    );

    expect(getSafeAppErrorMessageKey(error)).toBe("errors.forbidden");
  });
});

describe("getAppErrorDescriptionKey", () => {
  it("uses safe app-error copy or the caller fallback", () => {
    expect(
      getAppErrorDescriptionKey(
        new AppError({ code: "FORBIDDEN", message: "workspace leak" }),
        "errors.generic",
      ),
    ).toBe("errors.forbidden");
    expect(getAppErrorDescriptionKey(new Error("boom"), "errors.generic")).toBe(
      "errors.generic",
    );
  });
});

describe("getAppErrorDetailCode", () => {
  it("reads details.code from a coerced urql error", () => {
    const error = coerceAppError(
      new CombinedError({
        graphQLErrors: [
          {
            message: "backend copy that must not be matched",
            extensions: {
              code: "FORBIDDEN",
              details: { code: "LAST_OWNER_PROTECTED" },
            },
          },
        ],
      }),
    );

    expect(getAppErrorDetailCode(error)).toBe("LAST_OWNER_PROTECTED");
  });

  it("returns undefined when details or its code is absent", () => {
    expect(
      getAppErrorDetailCode(new AppError({ code: "FORBIDDEN", message: "x" })),
    ).toBeUndefined();
    expect(
      getAppErrorDetailCode(
        new AppError({ code: "FORBIDDEN", message: "x", details: { foo: 1 } }),
      ),
    ).toBeUndefined();
    expect(getAppErrorDetailCode(null)).toBeUndefined();
  });
});

describe("auth recovery GraphQL error helpers", () => {
  it("detects both unauthenticated and csrf validation failures", () => {
    expect(
      isUnauthenticatedGraphQLError({
        extensions: { code: "UNAUTHENTICATED" },
      }),
    ).toBe(true);
    expect(
      isCsrfValidationFailedGraphQLError({
        extensions: { code: "CSRF_VALIDATION_FAILED" },
      }),
    ).toBe(true);
  });

  it("keeps unauthenticated detection scoped to unauthenticated errors", () => {
    const csrfError = new CombinedError({
      graphQLErrors: [
        {
          message: "csrf mismatch",
          extensions: { code: "CSRF_VALIDATION_FAILED" },
        },
      ],
    });

    expect(hasUnauthenticatedGraphQLError(csrfError)).toBe(false);
  });
});
