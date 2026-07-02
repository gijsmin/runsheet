import { describe, expect, it } from "vitest";
import { normalizeEmail } from "./email";

describe("normalizeEmail", () => {
  it("trims surrounding whitespace", () => {
    expect(normalizeEmail("  user@example.com  ")).toBe("user@example.com");
  });

  it("lowercases the address", () => {
    expect(normalizeEmail("User@Example.COM")).toBe("user@example.com");
  });

  it("trims and lowercases combined", () => {
    expect(normalizeEmail(" User@Example.COM\n")).toBe("user@example.com");
  });

  it("leaves an already-normalized address unchanged", () => {
    expect(normalizeEmail("user@example.com")).toBe("user@example.com");
  });
});
