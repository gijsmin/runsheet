import { REDACT_PATHS, sanitizeLoggedRequest } from "@runsheet/observability";
import { describe, expect, it } from "vitest";

describe("observability redaction paths", () => {
  it("covers storage keys at top level and nested levels", () => {
    expect(REDACT_PATHS).toEqual(
      expect.arrayContaining([
        "storageKey",
        "storage_key",
        "*.storageKey",
        "*.storage_key",
      ]),
    );
  });

  it("covers password-reset and password-change sensitive fields", () => {
    expect(REDACT_PATHS).toEqual(
      expect.arrayContaining([
        "*.currentPassword",
        "*.current_password",
        "*.newPassword",
        "*.new_password",
        "*.passwordResetToken",
        "*.password_reset_token",
        "*.resetUrl",
        "*.reset_url",
        "*.token",
        "*.tokenHash",
      ]),
    );
  });

  it("covers request URLs and production secret env names", () => {
    expect(REDACT_PATHS).toEqual(
      expect.arrayContaining([
        "req.url",
        "req.originalUrl",
        "*.TOKEN_SECRET",
        "*.MAIL_OUTBOX_BODY_ENCRYPTION_KEY",
        "*.S3_SECRET_ACCESS_KEY",
        "*.GOOGLE_CLIENT_SECRET",
      ]),
    );
  });

  it("strips query strings from serialized request URLs", () => {
    const serialized = sanitizeLoggedRequest({
      id: "req-1",
      method: "GET",
      url: "/auth/oauth/google/callback?code=secret&state=secret",
      originalUrl: "/email/unsubscribe?token=secret",
      hostname: "api.example.test",
      remoteAddress: "127.0.0.1",
      remotePort: 1234,
    });

    expect(serialized).toMatchObject({
      id: "req-1",
      method: "GET",
      url: "/auth/oauth/google/callback",
      originalUrl: "/email/unsubscribe",
      host: "api.example.test",
    });
    expect(JSON.stringify(serialized)).not.toContain("secret");
  });
});
