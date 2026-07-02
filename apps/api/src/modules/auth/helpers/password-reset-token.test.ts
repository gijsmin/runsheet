import { describe, expect, it } from "vitest";
import { isPasswordResetUsable } from "./password-reset-token";

// Token generate/hash/format behavior is covered by action-token.test.ts.
describe("isPasswordResetUsable", () => {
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
