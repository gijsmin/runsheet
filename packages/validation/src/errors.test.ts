import { describe, expect, it } from "vitest";
import {
  customZodIssue,
  ERROR_CODES,
  getCustomIssueCode,
  isCustomIssue,
  isErrorCode,
} from "./errors";

describe("validation error helpers", () => {
  it("recognizes shared application error codes", () => {
    expect(ERROR_CODES).toContain("INVALID_INPUT");
    expect(ERROR_CODES).toContain("PLAN_LIMIT_EXCEEDED");
    expect(isErrorCode("INVALID_INPUT")).toBe(true);
    expect(isErrorCode("PLAN_LIMIT_EXCEEDED")).toBe(true);
    expect(isErrorCode("NOPE")).toBe(false);
  });

  it("builds and reads custom zod issues with application error codes", () => {
    const issue = customZodIssue("SLUG_TAKEN", ["slug"], {
      source: "workspace",
    });

    expect(issue).toMatchObject({
      code: "custom",
      path: ["slug"],
      params: {
        code: "SLUG_TAKEN",
        source: "workspace",
      },
    });
    expect(isCustomIssue(issue)).toBe(true);
    expect(getCustomIssueCode(issue)).toBe("SLUG_TAKEN");
  });
});
