export const REDACT_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  "req.url",
  "req.originalUrl",
  // Briefing access key (spec 0037) — targeted body-field redaction; the route
  // never logs the body, so this is defense-in-depth, not key-scanning.
  "req.body.key",
  "res.headers.set-cookie",
  "*.password",
  "*.currentPassword",
  "*.current_password",
  "*.newPassword",
  "*.new_password",
  "*.passwordHash",
  "*.token",
  "*.tokenHash",
  "*.token_hash",
  "*.passwordResetToken",
  "*.password_reset_token",
  "*.rawToken",
  "*.raw_token",
  "*.verificationToken",
  "*.verification_token",
  "*.emailVerificationToken",
  "*.email_verification_token",
  "*.accessToken",
  "*.refreshToken",
  "*.refreshTokenHash",
  "*.secret",
  "*.cookie",
  "storageKey",
  "storage_key",
  "*.storageKey",
  "*.storage_key",
  "*.rawUrl",
  "*.raw_url",
  "*.fileUrl",
  "*.downloadUrl",
  "*.storageUrl",
  "*.inviteLink",
  // Email payload — never log the body, subject, or plaintext recipient.
  "*.recipientEmail",
  "*.recipient_email",
  "*.html",
  "*.text",
  "*.subject",
  "*.inviteUrl",
  "*.invite_url",
  "*.resetUrl",
  "*.reset_url",
  "*.verifyUrl",
  "*.verify_url",
  "*.providerApiKey",
  "*.provider_api_key",
  "*.resendApiKey",
  "*.resend_api_key",
  "*.smtpPassword",
  "*.smtp_password",
  "*.TOKEN_SECRET",
  "*.HMAC_INTERNAL_SECRET",
  "*.ENCRYPTION_SECRET",
  "*.RESEND_API_KEY",
  "*.STRIPE_SECRET_KEY",
  "*.STRIPE_WEBHOOK_SECRET",
  "*.DATABASE_URL",
  "*.TEST_DATABASE_URL",
  "*.S3_SECRET_ACCESS_KEY",
  "*.GOOGLE_CLIENT_SECRET",
  "*.OTEL_EXPORTER_OTLP_HEADERS",
] as const;

/**
 * Sensitive-key matcher for deep-redacting free-form nested payloads (e.g. GraphQL
 * variables), which pino's path-based redact can't reach — it only does single-level
 * wildcards, so `variables.input.password` would slip through. Keep the families in
 * sync with the secrets in REDACT_PATHS above.
 */
const SENSITIVE_KEY_RE =
  /pass(word|wd)|token|secret|credential|authorization|\bcookie\b|api[_-]?key|storage[_-]?key|private[_-]?key|client[_-]?secret|webhook[_-]?secret|hmac|encryption/i;

const REDACTED = "[Redacted]";

/**
 * Recursively redacts values whose KEY looks sensitive, at any depth. Use for
 * arbitrary payloads (GraphQL variables) before they reach the logs. Bounded depth
 * guards against deeply-nested or cyclic input.
 */
export const redactDeep = (value: unknown, depth = 0): unknown => {
  if (value == null || depth > 8) return value;
  if (Array.isArray(value))
    return value.map((item) => redactDeep(item, depth + 1));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SENSITIVE_KEY_RE.test(key)
        ? REDACTED
        : redactDeep(val, depth + 1);
    }
    return out;
  }
  return value;
};
