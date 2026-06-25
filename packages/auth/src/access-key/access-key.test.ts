import { describe, expect, it } from "vitest";
import { generateAccessKey, isAccessKeyFormat } from "./access-key";

describe("isAccessKeyFormat", () => {
  it("accepts exactly 24 [A-Za-z0-9] chars", () => {
    expect(isAccessKeyFormat("A".repeat(24))).toBe(true);
    expect(isAccessKeyFormat("abcDEF123456GHIjkl789012")).toBe(true);
  });

  it("rejects wrong lengths", () => {
    expect(isAccessKeyFormat("A".repeat(23))).toBe(false);
    expect(isAccessKeyFormat("A".repeat(25))).toBe(false);
    expect(isAccessKeyFormat("")).toBe(false);
  });

  it("rejects the base64url `-`/`_` and other non-alphanumeric chars", () => {
    // The invitation-token alphabet (base64url) allows `-` and `_`; the access
    // key uses a strictly alphanumeric alphabet and must reject them.
    for (const bad of ["-", "_", "+", "/", " ", "="]) {
      expect(isAccessKeyFormat(`${"A".repeat(23)}${bad}`)).toBe(false);
    }
  });
});

describe("generateAccessKey", () => {
  it("always produces a value that passes isAccessKeyFormat", () => {
    for (let i = 0; i < 200; i++) {
      const key = generateAccessKey();
      expect(key).toHaveLength(24);
      expect(isAccessKeyFormat(key)).toBe(true);
    }
  });

  it("is effectively unique across many draws", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 1000; i++) seen.add(generateAccessKey());
    expect(seen.size).toBe(1000);
  });

  it("covers the full 62-char alphabet over many draws (rejection sampling leaves no gaps)", () => {
    const chars = new Set<string>();
    for (let i = 0; i < 500; i++) {
      for (const ch of generateAccessKey()) chars.add(ch);
    }
    // 500 * 24 = 12000 chars over a 62-char alphabet: every char should appear.
    expect(chars.size).toBe(62);
  });
});
