import { describe, expect, it } from "vitest";
import {
  emailSchema,
  idSchema,
  paginationSchema,
  slugSchema,
} from "./primitives";

describe("validation primitives", () => {
  it("normalizes email addresses", () => {
    expect(emailSchema.parse("  Alex@Example.COM  ")).toBe("alex@example.com");
  });

  it("validates ids and slugs", () => {
    expect(
      idSchema.safeParse("8e87f991-2357-48ab-997b-620132a3b2c4").success,
    ).toBe(true);
    expect(slugSchema.safeParse("launch-night").success).toBe(true);
    expect(slugSchema.safeParse("Launch_Night").success).toBe(false);
  });

  it("applies pagination defaults and bounds", () => {
    expect(paginationSchema.parse({})).toEqual({ limit: 20 });
    expect(paginationSchema.safeParse({ limit: 101 }).success).toBe(false);
  });
});
