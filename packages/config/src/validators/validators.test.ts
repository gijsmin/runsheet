import { describe, expect, it } from "vitest";
import { createConfigContext } from "../context";
import {
  requireAllInProduction,
  requireInProduction,
  validateProductionSecret,
  validateStripeSecretKeyFormat,
} from "./index";

describe("requireInProduction", () => {
  it("flags a missing value only in production", () => {
    const prod = createConfigContext("production");
    requireInProduction(prod, "DATABASE_URL", undefined);
    expect(prod.issues).toEqual([
      {
        key: "DATABASE_URL",
        message: "DATABASE_URL must be set in production",
      },
    ]);

    const dev = createConfigContext("development");
    requireInProduction(dev, "DATABASE_URL", undefined);
    expect(dev.issues).toEqual([]);
  });

  it("does not flag a present value, and supports a custom message", () => {
    const ctx = createConfigContext("production");
    requireInProduction(ctx, "DATABASE_URL", "postgres://x", "custom");
    expect(ctx.issues).toEqual([]);

    const ctx2 = createConfigContext("production");
    requireInProduction(
      ctx2,
      "STRIPE_SECRET_KEY",
      undefined,
      "needed for billing",
    );
    expect(ctx2.issues).toEqual([
      { key: "STRIPE_SECRET_KEY", message: "needed for billing" },
    ]);
  });
});

describe("requireAllInProduction", () => {
  it("reports the first missing entry with the built message", () => {
    const ctx = createConfigContext("production");
    requireAllInProduction(
      ctx,
      [
        ["S3_BUCKET", "bucket"],
        ["S3_ACCESS_KEY_ID", undefined],
        ["S3_SECRET_ACCESS_KEY", undefined],
      ],
      (key) => `${key} must be set to a non-empty value in production`,
    );
    expect(ctx.issues).toEqual([
      {
        key: "S3_ACCESS_KEY_ID",
        message:
          "S3_ACCESS_KEY_ID must be set to a non-empty value in production",
      },
    ]);
  });

  it("is a no-op outside production or when all present", () => {
    const dev = createConfigContext("development");
    requireAllInProduction(dev, [["A", undefined]], (k) => k);
    expect(dev.issues).toEqual([]);

    const prod = createConfigContext("production");
    requireAllInProduction(prod, [["A", "x"]], (k) => k);
    expect(prod.issues).toEqual([]);
  });
});

describe("validateProductionSecret", () => {
  it("requires presence and minimum length in production", () => {
    const missing = createConfigContext("production");
    validateProductionSecret(undefined, "TOKEN_SECRET", missing);
    expect(missing.issues[0]?.message).toContain(
      "must be set to a non-empty value",
    );

    const tooShort = createConfigContext("production");
    validateProductionSecret("short", "TOKEN_SECRET", tooShort);
    expect(tooShort.issues[0]?.message).toBe(
      "TOKEN_SECRET must be at least 32 characters in production",
    );

    const ok = createConfigContext("production");
    validateProductionSecret("x".repeat(32), "TOKEN_SECRET", ok);
    expect(ok.issues).toEqual([]);
  });

  it("does nothing outside production", () => {
    const dev = createConfigContext("development");
    validateProductionSecret(undefined, "TOKEN_SECRET", dev);
    expect(dev.issues).toEqual([]);
  });
});

describe("validateStripeSecretKeyFormat", () => {
  it("flags a malformed key but accepts test/live keys and undefined", () => {
    const bad = createConfigContext("development");
    validateStripeSecretKeyFormat("not-a-key", bad);
    expect(bad.issues[0]?.message).toBe(
      "STRIPE_SECRET_KEY must start with sk_test_ or sk_live_",
    );

    const ok = createConfigContext("development");
    validateStripeSecretKeyFormat("sk_test_abc", ok);
    validateStripeSecretKeyFormat(undefined, ok);
    expect(ok.issues).toEqual([]);
  });
});
