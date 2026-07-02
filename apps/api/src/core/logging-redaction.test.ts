import { REDACT_PATHS } from "@runsheet/observability";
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
});
