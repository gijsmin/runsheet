import {
  MAIL_FORGOT_PASSWORD_COLLAPSE_SECONDS,
  MAIL_MAX_ATTEMPTS,
} from "@runsheet/email/constants";
import { z } from "@runsheet/validation";

const DEFAULT_HMAC_SECRET_DEV =
  "dev-only-insecure-mail-hmac-secret-change-me-32";
const DEFAULT_HASH_SECRET_DEV = "dev-only-insecure-recipient-hash-secret-32";
const DEFAULT_BODY_ENCRYPTION_KEY_DEV =
  "ZGV2LW9ubHktaW5zZWN1cmUtb3V0Ym94LWtleS0zMmI";
const DEFAULT_PUBLIC_API_ORIGIN_DEV = "http://localhost:3000";

const baseEmailEnvSchema = z.object({
  MAIL_FROM_ADDRESS: z.string().optional(),
  MAIL_FROM_NAME: z.string().optional(),
  MAIL_REPLY_TO: z.string().optional(),
  MAIL_RECIPIENT_HASH_SECRET: z.string().optional(),
  MAIL_INTERNAL_HMAC_SECRET: z.string().optional(),
  MAIL_PUBLIC_API_ORIGIN: z.string().optional(),
  MAIL_OUTBOX_BODY_ENCRYPTION_KEY: z.string().optional(),
});

export type EmailConfig = {
  fromAddress: string;
  fromName: string;
  replyTo: string | null;
  recipientHashSecret: string;
  internalHmacSecret: string;
  unsubscribeTokenSecret: string;
  publicApiOrigin: string;
  dashboardOrigin: string;
  outboxBodyEncryptionKey: string;
  maxAttempts: number;
  forgotPasswordCollapseSeconds: number;
};

const isValidEmail = (value: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const parseBodyEncryptionKey = (value: string): string => {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error(
      "MAIL_OUTBOX_BODY_ENCRYPTION_KEY must be a base64url 32-byte secret",
    );
  }
  if (Buffer.from(value, "base64url").length !== 32) {
    throw new Error(
      "MAIL_OUTBOX_BODY_ENCRYPTION_KEY must decode to exactly 32 bytes",
    );
  }
  return value;
};

const requireProductionSecret = (
  name: string,
  value: string | undefined,
): string => {
  const provided = value?.trim();
  if (!provided) {
    throw new Error(`${name} must be set in production`);
  }
  if (provided.length < 32) {
    throw new Error(`${name} must be at least 32 characters in production`);
  }
  return provided;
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

/** Parses email-related env vars. Production validation lives in `app/config.ts`. */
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
    if (parsed.MAIL_FROM_ADDRESS && !isValidEmail(parsed.MAIL_FROM_ADDRESS)) {
      throw new Error("MAIL_FROM_ADDRESS must be a valid email address");
    }
    requireProductionSecret(
      "MAIL_RECIPIENT_HASH_SECRET",
      parsed.MAIL_RECIPIENT_HASH_SECRET,
    );
    requireProductionSecret(
      "MAIL_INTERNAL_HMAC_SECRET",
      parsed.MAIL_INTERNAL_HMAC_SECRET,
    );
    if (!parsed.MAIL_PUBLIC_API_ORIGIN) {
      throw new Error("MAIL_PUBLIC_API_ORIGIN must be set in production");
    }
    if (!parsed.MAIL_OUTBOX_BODY_ENCRYPTION_KEY) {
      throw new Error(
        "MAIL_OUTBOX_BODY_ENCRYPTION_KEY must be set in production",
      );
    }
  }

  const outboxBodyEncryptionKey = parseBodyEncryptionKey(
    parsed.MAIL_OUTBOX_BODY_ENCRYPTION_KEY ?? DEFAULT_BODY_ENCRYPTION_KEY_DEV,
  );

  return {
    fromAddress: parsed.MAIL_FROM_ADDRESS ?? "Runsheet <no-reply@localhost>",
    fromName: parsed.MAIL_FROM_NAME ?? "Runsheet",
    replyTo: parsed.MAIL_REPLY_TO ?? null,
    recipientHashSecret:
      parsed.MAIL_RECIPIENT_HASH_SECRET ?? DEFAULT_HASH_SECRET_DEV,
    internalHmacSecret:
      parsed.MAIL_INTERNAL_HMAC_SECRET ?? DEFAULT_HMAC_SECRET_DEV,
    unsubscribeTokenSecret: options.tokenSecret,
    publicApiOrigin: parsePublicApiOrigin(
      parsed.MAIL_PUBLIC_API_ORIGIN ?? DEFAULT_PUBLIC_API_ORIGIN_DEV,
    ),
    dashboardOrigin: options.dashboardOrigin ?? "http://localhost:3300",
    outboxBodyEncryptionKey,
    maxAttempts: MAIL_MAX_ATTEMPTS,
    forgotPasswordCollapseSeconds: MAIL_FORGOT_PASSWORD_COLLAPSE_SECONDS,
  };
};
