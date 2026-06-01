import { describe, expect, it } from "vitest";
import {
  generateEmailVerificationToken,
  hashEmailVerificationToken,
  isEmailVerificationTokenFormat,
} from "./email-verification-token";

describe("email verification token", () => {
  it("generates unique 24-character base64url tokens", () => {
    const first = generateEmailVerificationToken();
    const second = generateEmailVerificationToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(second).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(first).not.toBe(second);
  });

  it("validates only exact 24-character base64url token strings", () => {
    expect(isEmailVerificationTokenFormat("A".repeat(23))).toBe(false);
    expect(isEmailVerificationTokenFormat("A".repeat(24))).toBe(true);
    expect(isEmailVerificationTokenFormat(`${"A".repeat(23)}+`)).toBe(false);
    expect(isEmailVerificationTokenFormat("A".repeat(25))).toBe(false);
  });

  it("hashes deterministically to a 24-character value that is not the raw token", () => {
    const raw = generateEmailVerificationToken();

    expect(hashEmailVerificationToken(raw)).toBe(
      hashEmailVerificationToken(raw),
    );
    expect(hashEmailVerificationToken(raw)).not.toBe(raw);
    expect(hashEmailVerificationToken(raw)).toMatch(/^[A-Za-z0-9_-]{24}$/);
  });

  it("produces different hashes for different secrets", () => {
    const raw = "A".repeat(24);

    expect(hashEmailVerificationToken(raw, "secret-one")).not.toBe(
      hashEmailVerificationToken(raw, "secret-two"),
    );
  });
});
