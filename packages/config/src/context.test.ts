import { describe, expect, it } from "vitest";
import { assertNoConfigIssues, createConfigContext } from "./context";
import { ConfigError } from "./errors";

describe("createConfigContext", () => {
  it("derives mode flags from the env mode", () => {
    expect(createConfigContext("production")).toMatchObject({
      isProduction: true,
      isDevelopment: false,
      isTest: false,
    });
    expect(createConfigContext("development")).toMatchObject({
      isDevelopment: true,
    });
    expect(createConfigContext("test")).toMatchObject({ isTest: true });
  });
});

describe("assertNoConfigIssues", () => {
  it("does nothing when no issues were collected", () => {
    const ctx = createConfigContext("development");
    expect(() => assertNoConfigIssues(ctx)).not.toThrow();
  });

  it("throws an aggregated ConfigError with the collected issues", () => {
    const ctx = createConfigContext("production");
    ctx.addIssue("must be set in production", "DATABASE_URL");
    ctx.addIssue("must start with sk_test_ or sk_live_", "STRIPE_SECRET_KEY");

    let thrown: unknown;
    try {
      assertNoConfigIssues(ctx);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(ConfigError);
    expect((thrown as ConfigError).issues).toEqual([
      { key: "DATABASE_URL", message: "must be set in production" },
      {
        key: "STRIPE_SECRET_KEY",
        message: "must start with sk_test_ or sk_live_",
      },
    ]);
  });
});
