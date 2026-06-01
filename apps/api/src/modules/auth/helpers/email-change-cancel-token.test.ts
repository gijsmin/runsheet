import { describe, expect, it } from "vitest";
import {
  generateEmailChangeCancelToken,
  hashEmailChangeCancelToken,
  isEmailChangeCancelTokenFormat,
} from "./email-change-cancel-token";

describe("email change cancel token", () => {
  it("generates unique 24-character base64url tokens", () => {
    const first = generateEmailChangeCancelToken();
    const second = generateEmailChangeCancelToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(second).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(first).not.toBe(second);
  });

  it("validates only exact 24-character base64url token strings", () => {
    expect(isEmailChangeCancelTokenFormat("A".repeat(23))).toBe(false);
    expect(isEmailChangeCancelTokenFormat("A".repeat(24))).toBe(true);
    expect(isEmailChangeCancelTokenFormat(`${"A".repeat(23)}+`)).toBe(false);
    expect(isEmailChangeCancelTokenFormat("A".repeat(25))).toBe(false);
  });

  it("hashes deterministically to a 24-character value that is not the raw token", () => {
    const raw = generateEmailChangeCancelToken();

    expect(hashEmailChangeCancelToken(raw)).toBe(
      hashEmailChangeCancelToken(raw),
    );
    expect(hashEmailChangeCancelToken(raw)).not.toBe(raw);
    expect(hashEmailChangeCancelToken(raw)).toMatch(/^[A-Za-z0-9_-]{24}$/);
  });

  it("produces different hashes for different secrets, independent of TOKEN_SECRET", () => {
    const raw = "A".repeat(24);

    expect(hashEmailChangeCancelToken(raw, "secret-one")).not.toBe(
      hashEmailChangeCancelToken(raw, "secret-two"),
    );
  });
});
