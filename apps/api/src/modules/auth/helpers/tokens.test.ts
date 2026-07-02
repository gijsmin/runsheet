import { describe, expect, it } from "vitest";
import {
  generateCsrfToken,
  generateRefreshToken,
  signAccessToken,
  verifyAccessToken,
  verifyAccessTokenIgnoringExpiry,
} from "./tokens";

const SECRET = "test-secret-test-secret-test-secret-test";

describe("auth token helpers", () => {
  it("generates non-empty, unique base64url refresh tokens", () => {
    const first = generateRefreshToken();
    const second = generateRefreshToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(first.length).toBe(43);
    expect(first).not.toBe(second);
  });

  it("generates non-empty, unique base64url csrf tokens", () => {
    const first = generateCsrfToken();
    const second = generateCsrfToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(first.length).toBe(43);
    expect(first).not.toBe(second);
  });

  it("round-trips an access token and rejects a wrong secret", async () => {
    const { token, expiresAt } = await signAccessToken({
      userId: "user_1",
      sessionId: "session_1",
      secret: SECRET,
      ttlSeconds: 60,
    });
    expect(expiresAt.getTime()).toBeGreaterThan(Date.now());

    await expect(verifyAccessToken(token, SECRET)).resolves.toEqual({
      userId: "user_1",
      sessionId: "session_1",
    });
    await expect(verifyAccessToken(token, "other-secret")).resolves.toBeNull();
    await expect(verifyAccessToken("garbage", SECRET)).resolves.toBeNull();
  });

  it("rejects an expired access token except via the logout-only verifier", async () => {
    const { token } = await signAccessToken({
      userId: "user_1",
      sessionId: "session_1",
      secret: SECRET,
      ttlSeconds: -1,
    });

    await expect(verifyAccessToken(token, SECRET)).resolves.toBeNull();
    await expect(
      verifyAccessTokenIgnoringExpiry(token, SECRET),
    ).resolves.toEqual({ userId: "user_1", sessionId: "session_1" });
    await expect(
      verifyAccessTokenIgnoringExpiry(token, "other-secret"),
    ).resolves.toBeNull();
  });
});
