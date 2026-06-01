import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import { parsePlanLimitError } from "./plan-limit-error";

describe("parsePlanLimitError", () => {
  it("parses valid plan-limit details", () => {
    const error = new AppError({
      code: "PLAN_LIMIT_EXCEEDED",
      message: "Plan limit reached",
      details: {
        resource: "active_events",
        current: 1,
        limit: 1,
      },
    });

    expect(parsePlanLimitError(error)).toEqual({
      resource: "active_events",
      current: 1,
      limit: 1,
      violations: [],
    });
  });

  it("returns null for unrelated errors", () => {
    const error = new AppError({
      code: "FORBIDDEN",
      message: "Forbidden",
    });

    expect(parsePlanLimitError(error)).toBeNull();
  });

  it("returns null for malformed details", () => {
    const error = new AppError({
      code: "PLAN_LIMIT_EXCEEDED",
      message: "Plan limit reached",
      details: {
        resource: "workspace_users",
        current: "1",
        limit: 1,
      },
    });

    expect(parsePlanLimitError(error)).toBeNull();
  });

  it("parses valid violations and drops malformed violation rows", () => {
    const error = new AppError({
      code: "PLAN_LIMIT_EXCEEDED",
      message: "Plan limit reached",
      details: {
        resource: "active_events",
        current: 2,
        limit: 1,
        violations: [
          { resource: "active_events", current: 2, limit: 1 },
          { resource: "workspace_users", current: "2", limit: 1 },
        ],
      },
    });

    expect(parsePlanLimitError(error)?.violations).toEqual([
      { resource: "active_events", current: 2, limit: 1 },
    ]);
  });
});
