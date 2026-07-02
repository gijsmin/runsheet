import { describe, expect, it } from "vitest";
import {
  generateActionToken,
  hashActionToken,
  isActionTokenFormat,
} from "./action-token";

// Shared by the email-change, email-change-cancel, email-verification, and
// password-reset token modules, which are thin aliases over these helpers.
describe("action token", () => {
  it("generates unique 24-character base64url tokens", () => {
    const first = generateActionToken();
    const second = generateActionToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(second).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(first).not.toBe(second);
  });

  it("validates only exact 24-character base64url token strings", () => {
    expect(isActionTokenFormat("A".repeat(23))).toBe(false);
    expect(isActionTokenFormat("A".repeat(24))).toBe(true);
    expect(isActionTokenFormat(`${"A".repeat(23)}+`)).toBe(false);
    expect(isActionTokenFormat("A".repeat(25))).toBe(false);
  });

  it("hashes deterministically to a 24-character value that is not the raw token", () => {
    const raw = generateActionToken();

    expect(hashActionToken(raw)).toBe(hashActionToken(raw));
    expect(hashActionToken(raw)).not.toBe(raw);
    expect(hashActionToken(raw)).toMatch(/^[A-Za-z0-9_-]{24}$/);
  });

  it("produces different hashes for different secrets", () => {
    const raw = "A".repeat(24);

    expect(hashActionToken(raw, "secret-one")).not.toBe(
      hashActionToken(raw, "secret-two"),
    );
  });
});
