import { describe, expect, it } from "vitest";
import { isValidRemarkBody, REMARK_BODY_MAX } from "./attendee-remark-form";

describe("isValidRemarkBody", () => {
  it("rejects empty and whitespace-only bodies", () => {
    expect(isValidRemarkBody("")).toBe(false);
    expect(isValidRemarkBody("   \n\t ")).toBe(false);
  });

  it("accepts a trimmed body within 1–4000 chars", () => {
    expect(isValidRemarkBody("  hello  ")).toBe(true);
    expect(isValidRemarkBody("a".repeat(REMARK_BODY_MAX))).toBe(true);
  });

  it("rejects a body longer than 4000 trimmed chars", () => {
    expect(isValidRemarkBody("a".repeat(REMARK_BODY_MAX + 1))).toBe(false);
  });
});
