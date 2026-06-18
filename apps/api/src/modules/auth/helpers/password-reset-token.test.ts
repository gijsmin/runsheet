import { describe, expect, it } from "vitest";
import {
  generatePasswordResetToken,
  hashPasswordResetToken,
  isPasswordResetUsable,
} from "./password-reset-token";

describe("password reset token", () => {
  it("generates unique 24-character base64url tokens", () => {
    const first = generatePasswordResetToken();
    const second = generatePasswordResetToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(second).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(first).not.toBe(second);
  });

  it("hashes deterministically to a 24-character value that is not the raw token", () => {
    const raw = generatePasswordResetToken();

    expect(hashPasswordResetToken(raw)).toBe(hashPasswordResetToken(raw));
    expect(hashPasswordResetToken(raw)).not.toBe(raw);
    expect(hashPasswordResetToken(raw)).toMatch(/^[A-Za-z0-9_-]{24}$/);
  });

  it("produces different hashes for different secrets", () => {
    const raw = "same-reset-token";

    expect(hashPasswordResetToken(raw, "secret-one")).not.toBe(
      hashPasswordResetToken(raw, "secret-two"),
    );
  });

  it("treats expired, used, and superseded rows as unusable", () => {
    const future = new Date(Date.now() + 60_000);
    const past = new Date(Date.now() - 60_000);

    expect(
      isPasswordResetUsable({
        expiresAt: future,
        consumedAt: null,
        supersededAt: null,
      }),
    ).toBe(true);
    expect(
      isPasswordResetUsable({
        expiresAt: past,
        consumedAt: null,
        supersededAt: null,
      }),
    ).toBe(false);
    expect(
      isPasswordResetUsable({
        expiresAt: future,
        consumedAt: new Date(),
        supersededAt: null,
      }),
    ).toBe(false);
    expect(
      isPasswordResetUsable({
        expiresAt: future,
        consumedAt: null,
        supersededAt: new Date(),
      }),
    ).toBe(false);
  });

  it("treats expiresAt == now as expired (strict, not inclusive)", () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const row = { consumedAt: null, supersededAt: null };

    expect(isPasswordResetUsable({ ...row, expiresAt: now }, now)).toBe(false);
    expect(
      isPasswordResetUsable(
        { ...row, expiresAt: new Date(now.getTime() - 1) },
        now,
      ),
    ).toBe(false);
    expect(
      isPasswordResetUsable(
        { ...row, expiresAt: new Date(now.getTime() + 1) },
        now,
      ),
    ).toBe(true);
  });
});
