import { describe, expect, it } from "vitest";
import {
  generateEmailChangeToken,
  hashEmailChangeToken,
  isEmailChangeTokenFormat,
} from "./email-change-token";

describe("email change token", () => {
  it("generates unique 24-character base64url tokens", () => {
    const first = generateEmailChangeToken();
    const second = generateEmailChangeToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(second).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(first).not.toBe(second);
  });

  it("validates only exact 24-character base64url token strings", () => {
    expect(isEmailChangeTokenFormat("A".repeat(23))).toBe(false);
    expect(isEmailChangeTokenFormat("A".repeat(24))).toBe(true);
    expect(isEmailChangeTokenFormat(`${"A".repeat(23)}+`)).toBe(false);
    expect(isEmailChangeTokenFormat("A".repeat(25))).toBe(false);
  });

  it("hashes deterministically to a 24-character value that is not the raw token", () => {
    const raw = generateEmailChangeToken();

    expect(hashEmailChangeToken(raw)).toBe(hashEmailChangeToken(raw));
    expect(hashEmailChangeToken(raw)).not.toBe(raw);
    expect(hashEmailChangeToken(raw)).toMatch(/^[A-Za-z0-9_-]{24}$/);
  });

  it("produces different hashes for different secrets", () => {
    const raw = "A".repeat(24);

    expect(hashEmailChangeToken(raw, "secret-one")).not.toBe(
      hashEmailChangeToken(raw, "secret-two"),
    );
  });
});
