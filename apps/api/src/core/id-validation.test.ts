import { idSchema } from "@runsheet/validation";
import { describe, expect, it } from "vitest";

describe("shared idSchema", () => {
  it("accepts UUIDs and rejects arbitrary non-empty strings", () => {
    expect(() =>
      idSchema.parse("018f64d6-5c1f-7a2b-8f1e-2c0f4db31234"),
    ).not.toThrow();

    expect(() => idSchema.parse("not-a-database-id")).toThrow();
  });
});
