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

  it("rejection-samples biased bytes and maps accepted bytes through the alphabet", () => {
    // Deterministic instead of probabilistic: inject the byte source. For a
    // 62-char alphabet the rejection threshold is 248 (256 - 256 % 62), so bytes
    // >= 248 are skipped to avoid modulo bias. Feed a rejected 248, then 0..22
    // (→ "A".."W"), and supply byte 23 (→ "X") on the refill draw.
    const alphabet =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    const draws = [
      Uint8Array.from([248, ...Array.from({ length: 23 }, (_, i) => i)]),
      Uint8Array.from(Array.from({ length: 24 }, (_, i) => 23 + i)),
    ];
    const nextDraw = (): Uint8Array => {
      const buf = draws.shift();
      if (!buf) throw new Error("ran out of mocked bytes");
      return buf;
    };

    expect(generateAccessKey(nextDraw)).toBe(alphabet.slice(0, 24));
  });
});
