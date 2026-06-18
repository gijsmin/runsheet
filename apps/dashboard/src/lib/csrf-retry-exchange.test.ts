import { CombinedError, type OperationResult } from "urql";
import { describe, expect, it } from "vitest";
import { isCsrfRetryableResult } from "@/lib/csrf-retry-exchange";

const makeResult = (
  code: string | null,
  context: { csrfRetried?: boolean } = {},
): OperationResult =>
  ({
    operation: { context },
    error: code
      ? new CombinedError({
          graphQLErrors: [{ message: "x", extensions: { code } }],
        })
      : undefined,
  }) as unknown as OperationResult;

describe("isCsrfRetryableResult", () => {
  it("retries a first CSRF validation failure", () => {
    expect(isCsrfRetryableResult(makeResult("CSRF_VALIDATION_FAILED"))).toBe(
      true,
    );
  });

  it("does not retry once the operation was already replayed", () => {
    expect(
      isCsrfRetryableResult(
        makeResult("CSRF_VALIDATION_FAILED", { csrfRetried: true }),
      ),
    ).toBe(false);
  });

  it("ignores non-CSRF errors", () => {
    expect(isCsrfRetryableResult(makeResult("UNAUTHENTICATED"))).toBe(false);
  });

  it("ignores successful results", () => {
    expect(isCsrfRetryableResult(makeResult(null))).toBe(false);
  });
});
