import { MAIL_MAX_ATTEMPTS } from "@runsheet/email/constants";
import { z } from "@runsheet/validation";

const DEFAULT_ENCRYPTION_SECRET_DEV =
  "ZGV2LW9ubHktaW5zZWN1cmUtb3V0Ym94LWtleS0zMmI";
const DEFAULT_INTERNAL_HMAC_DEV = "dev-only-insecure-internal-hmac-secret-32";
const DEFAULT_PUBLIC_API_ORIGIN_DEV = "http://localhost:3000";

const baseEmailEnvSchema = z.object({
  MAIL_FROM_ADDRESS: z.string().optional(),
  MAIL_REPLY_TO: z.string().optional(),
  HMAC_INTERNAL_SECRET: z.string().optional(),
  MAIL_PUBLIC_API_ORIGIN: z.string().optional(),
  ENCRYPTION_SECRET: z.string().optional(),
});

export type EmailConfig = {
  fromAddress: string;
  replyTo: string | null;
  // Signing/hashing secret shared with auth (recipient hash, unsubscribe token).
  tokenSecret: string;
  // Bearer for internal email routes — its own secret (HMAC_INTERNAL_SECRET).
  internalHmacSecret: string;
  publicApiOrigin: string;
  dashboardOrigin: string;
  outboxBodyEncryptionKey: string;
  maxAttempts: number;
};

const isValidEmail = (value: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const parseBodyEncryptionKey = (value: string): string => {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error("ENCRYPTION_SECRET must be a base64url 32-byte secret");
  }
  if (Buffer.from(value, "base64url").length !== 32) {
    throw new Error("ENCRYPTION_SECRET must decode to exactly 32 bytes");
  }
  return value;
};

const parsePublicApiOrigin = (value: string): string => {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("MAIL_PUBLIC_API_ORIGIN must be a valid http(s) origin");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("MAIL_PUBLIC_API_ORIGIN must be a valid http(s) origin");
  }
  if (url.pathname !== "/" || url.search || url.hash) {
    throw new Error("MAIL_PUBLIC_API_ORIGIN must not include a path");
  }
  return url.origin;
};

/** Parses email-related env vars; strict checks apply when `isProduction`. */
export const parseEmailConfig = (
  env: NodeJS.ProcessEnv,
  options: {
    isProduction: boolean;
    dashboardOrigin?: string;
    tokenSecret: string;
  },
): EmailConfig => {
  const parsed = baseEmailEnvSchema.parse(env);

  if (options.isProduction) {
    if (!parsed.MAIL_FROM_ADDRESS) {
      throw new Error("MAIL_FROM_ADDRESS must be set in production");
    }
    if (!isValidEmail(parsed.MAIL_FROM_ADDRESS)) {
      throw new Error("MAIL_FROM_ADDRESS must be a valid email address");
    }
    if (
      !parsed.HMAC_INTERNAL_SECRET ||
      parsed.HMAC_INTERNAL_SECRET.trim().length < 32
    ) {
      throw new Error(
        "HMAC_INTERNAL_SECRET must be set to at least 32 characters in production",
      );
    }
    if (!parsed.MAIL_PUBLIC_API_ORIGIN) {
      throw new Error("MAIL_PUBLIC_API_ORIGIN must be set in production");
    }
    if (!parsed.ENCRYPTION_SECRET) {
      throw new Error("ENCRYPTION_SECRET must be set in production");
    }
  }

  const outboxBodyEncryptionKey = parseBodyEncryptionKey(
    parsed.ENCRYPTION_SECRET ?? DEFAULT_ENCRYPTION_SECRET_DEV,
  );

  return {
    fromAddress: parsed.MAIL_FROM_ADDRESS ?? "Runsheet <no-reply@localhost>",
    replyTo: parsed.MAIL_REPLY_TO ?? null,
    tokenSecret: options.tokenSecret,
    internalHmacSecret:
      parsed.HMAC_INTERNAL_SECRET ?? DEFAULT_INTERNAL_HMAC_DEV,
    publicApiOrigin: parsePublicApiOrigin(
      parsed.MAIL_PUBLIC_API_ORIGIN ?? DEFAULT_PUBLIC_API_ORIGIN_DEV,
    ),
    dashboardOrigin: options.dashboardOrigin ?? "http://localhost:3300",
    outboxBodyEncryptionKey,
    maxAttempts: MAIL_MAX_ATTEMPTS,
  };
};
