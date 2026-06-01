import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const CLIENT_ID = "google-client-id.test";
const ISSUER = "https://accounts.google.com";
const NONCE = "nonce-value";
const OAUTH_TEST_TIMEOUT_MS = 20_000;

describe("verifyGoogleIdToken", () => {
  beforeEach(() => {
    vi.stubEnv("GOOGLE_CLIENT_ID", CLIENT_ID);
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "client-secret");
    vi.stubEnv(
      "GOOGLE_OAUTH_REDIRECT_URI",
      "https://api.runsheet.test/auth/oauth/google/callback",
    );
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it(
    "accepts a valid Google ID token and normalizes email",
    async () => {
      const { verifyGoogleIdToken } = await import("./google-token");
      const { token, getKey } = await signToken({});

      await expect(
        verifyGoogleIdToken(token, { expectedNonce: NONCE, getKey }),
      ).resolves.toMatchObject({
        sub: "google-sub",
        email: "alex@example.com",
        emailVerified: true,
        nonce: NONCE,
      });
    },
    OAUTH_TEST_TIMEOUT_MS,
  );

  it(
    "accepts a multi-audience token only when azp matches this OAuth client",
    async () => {
      const { verifyGoogleIdToken } = await import("./google-token");
      const { token, getKey } = await signToken({
        audience: [CLIENT_ID, "other-client"],
        azp: CLIENT_ID,
      });

      await expect(
        verifyGoogleIdToken(token, { expectedNonce: NONCE, getKey }),
      ).resolves.toMatchObject({
        sub: "google-sub",
        email: "alex@example.com",
      });
    },
    OAUTH_TEST_TIMEOUT_MS,
  );

  it(
    "rejects multi-audience tokens without matching azp",
    async () => {
      const { verifyGoogleIdToken } = await import("./google-token");
      const { token, getKey } = await signToken({
        audience: [CLIENT_ID, "other-client"],
      });

      await expect(
        verifyGoogleIdToken(token, { expectedNonce: NONCE, getKey }),
      ).rejects.toThrow(/azp|audience/i);
    },
    OAUTH_TEST_TIMEOUT_MS,
  );

  it.each([
    ["wrong issuer", { issuer: "https://evil.test" }],
    ["wrong audience", { audience: "other-client" }],
    ["wrong azp", { azp: "other-client" }],
    ["wrong nonce", { nonce: "other-nonce" }],
    ["missing sub", { missingSub: true }],
    ["missing email", { missingEmail: true }],
    ["unreasonable iat", { iatOffsetSeconds: -7200 }],
  ])(
    "rejects %s",
    async (_name, overrides) => {
      const { verifyGoogleIdToken } = await import("./google-token");
      const { token, getKey } = await signToken(overrides);

      await expect(
        verifyGoogleIdToken(token, { expectedNonce: NONCE, getKey }),
      ).rejects.toThrow();
    },
    OAUTH_TEST_TIMEOUT_MS,
  );
});

const signToken = async (overrides: {
  issuer?: string;
  audience?: string | string[];
  azp?: string;
  nonce?: string;
  sub?: string;
  email?: string;
  missingSub?: boolean;
  missingEmail?: boolean;
  iatOffsetSeconds?: number;
}) => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = await exportJWK(publicKey);
  jwk.kid = "kid-1";
  const now = Math.floor(Date.now() / 1000) + (overrides.iatOffsetSeconds ?? 0);
  const payload = {
    ...(overrides.missingSub ? {} : { sub: overrides.sub ?? "google-sub" }),
    ...(overrides.missingEmail
      ? {}
      : { email: overrides.email ?? "Alex@Example.COM" }),
    email_verified: true,
    nonce: overrides.nonce ?? NONCE,
    ...(overrides.azp ? { azp: overrides.azp } : {}),
  };
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "RS256", kid: "kid-1" })
    .setIssuer(overrides.issuer ?? ISSUER)
    .setAudience(overrides.audience ?? CLIENT_ID)
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(privateKey);
  return {
    token,
    getKey: createLocalJWKSet({ keys: [jwk] }),
  };
};
