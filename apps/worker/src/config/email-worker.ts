import {
  type ConfigContext,
  type InferFields,
  optionalBoolean,
  optionalNonEmptyString,
} from "@runsheet/config";
import {
  MAIL_BACKOFF_BASE_MS,
  MAIL_BACKOFF_MAX_MS,
  MAIL_CANCELLED_BODY_RETENTION_MS,
  MAIL_FAILED_BODY_RETENTION_MS,
  MAIL_STALE_QUEUED_DAYS,
  MAIL_WORKER_CONCURRENCY,
  MAIL_WORKER_LEASE_SECONDS,
  MAIL_WORKER_POLL_INTERVAL_MS,
} from "@runsheet/email/constants";
import { z } from "@runsheet/validation";
import { OUTBOX_BACKSTOP_DEFAULT_POLL_INTERVAL_MS } from "./outbox-backstop";

// Dev-only fallback so the worker can decrypt outbox bodies without config.
// MUST match the API producer's MAIL_OUTBOX_BODY_ENCRYPTION_KEY in production.
const DEV_DEFAULT_OUTBOX_BODY_ENCRYPTION_KEY =
  "ZGV2LW9ubHktaW5zZWN1cmUtb3V0Ym94LWtleS0zMmI";

export const emailWorkerFields = {
  EMAIL_WORKER_ENABLED: optionalBoolean,
  MAIL_WORKER_INPROCESS: optionalBoolean,
  // Durability backstop: a low-frequency reconciliation poller that drains
  // committed `email_outbox` rows a swallowed Pub/Sub publish stranded. On by
  // default outside tests; gated by the email worker being enabled (needs the
  // provider). See config/outbox-backstop.ts.
  EMAIL_OUTBOX_BACKSTOP_ENABLED: optionalBoolean,
  EMAIL_OUTBOX_BACKSTOP_POLL_INTERVAL_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(OUTBOX_BACKSTOP_DEFAULT_POLL_INTERVAL_MS),
  MAIL_PROVIDER: z.enum(["resend", "capture"]).optional(),
  RESEND_API_KEY: optionalNonEmptyString,
  MAIL_OUTBOX_BODY_ENCRYPTION_KEY: optionalNonEmptyString,
  MAIL_WORKER_POLL_INTERVAL_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(MAIL_WORKER_POLL_INTERVAL_MS),
  MAIL_WORKER_CONCURRENCY: z.coerce
    .number()
    .int()
    .positive()
    .default(MAIL_WORKER_CONCURRENCY),
  MAIL_WORKER_LEASE_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(MAIL_WORKER_LEASE_SECONDS),
  MAIL_BACKOFF_BASE_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(MAIL_BACKOFF_BASE_MS),
  MAIL_BACKOFF_MAX_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(MAIL_BACKOFF_MAX_MS),
  MAIL_FAILED_BODY_RETENTION_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(MAIL_FAILED_BODY_RETENTION_MS),
  MAIL_CANCELLED_BODY_RETENTION_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(MAIL_CANCELLED_BODY_RETENTION_MS),
  MAIL_STALE_QUEUED_DAYS: z.coerce
    .number()
    .int()
    .positive()
    .default(MAIL_STALE_QUEUED_DAYS),
};

type EmailWorkerEnv = InferFields<typeof emailWorkerFields>;

/** Email worker runs in-process unless disabled; off by default under test. */
const isEmailWorkerEnabled = (
  env: EmailWorkerEnv,
  ctx: ConfigContext,
): boolean =>
  (env.EMAIL_WORKER_ENABLED ?? !ctx.isTest) &&
  env.MAIL_WORKER_INPROCESS !== false;

const validateBodyEncryptionKey = (
  value: string | undefined,
  ctx: ConfigContext,
): void => {
  if (!value) return;
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    ctx.addIssue(
      "MAIL_OUTBOX_BODY_ENCRYPTION_KEY must be a base64url 32-byte secret",
      "MAIL_OUTBOX_BODY_ENCRYPTION_KEY",
    );
    return;
  }
  if (Buffer.from(value, "base64url").length !== 32) {
    ctx.addIssue(
      "MAIL_OUTBOX_BODY_ENCRYPTION_KEY must decode to exactly 32 bytes",
      "MAIL_OUTBOX_BODY_ENCRYPTION_KEY",
    );
  }
};

const validateEmailWorkerEnv = (
  env: EmailWorkerEnv,
  ctx: ConfigContext,
): void => {
  const provider = env.MAIL_PROVIDER ?? "capture";
  if (ctx.isProduction) {
    if (!env.MAIL_PROVIDER) {
      ctx.addIssue("MAIL_PROVIDER must be set in production", "MAIL_PROVIDER");
    }
    if (provider === "capture") {
      ctx.addIssue(
        "MAIL_PROVIDER=capture is not allowed in production",
        "MAIL_PROVIDER",
      );
    }
    if (!env.MAIL_OUTBOX_BODY_ENCRYPTION_KEY) {
      ctx.addIssue(
        "MAIL_OUTBOX_BODY_ENCRYPTION_KEY must be set in production",
        "MAIL_OUTBOX_BODY_ENCRYPTION_KEY",
      );
    }
  }
  if (provider === "resend" && !env.RESEND_API_KEY) {
    ctx.addIssue(
      "RESEND_API_KEY must be set when MAIL_PROVIDER is 'resend'",
      "RESEND_API_KEY",
    );
  }
  validateBodyEncryptionKey(env.MAIL_OUTBOX_BODY_ENCRYPTION_KEY, ctx);
};

/** Transactional email delivery worker config + provider/secret validation. */
export function buildEmailWorker(env: EmailWorkerEnv, ctx: ConfigContext) {
  const enabled = isEmailWorkerEnabled(env, ctx);
  if (enabled) {
    validateEmailWorkerEnv(env, ctx);
  }
  return {
    email: {
      enabled,
      provider: env.MAIL_PROVIDER ?? "capture",
      resendApiKey: env.RESEND_API_KEY ?? null,
      backstop: {
        // Requires the email worker (and thus the provider) to be enabled.
        enabled: enabled && (env.EMAIL_OUTBOX_BACKSTOP_ENABLED ?? !ctx.isTest),
        pollIntervalMs: env.EMAIL_OUTBOX_BACKSTOP_POLL_INTERVAL_MS,
      },
      worker: {
        outboxBodyEncryptionKey:
          env.MAIL_OUTBOX_BODY_ENCRYPTION_KEY ??
          DEV_DEFAULT_OUTBOX_BODY_ENCRYPTION_KEY,
        workerPollIntervalMs: env.MAIL_WORKER_POLL_INTERVAL_MS,
        workerConcurrency: env.MAIL_WORKER_CONCURRENCY,
        workerLeaseSeconds: env.MAIL_WORKER_LEASE_SECONDS,
        backoffBaseMs: env.MAIL_BACKOFF_BASE_MS,
        backoffMaxMs: env.MAIL_BACKOFF_MAX_MS,
        failedBodyRetentionMs: env.MAIL_FAILED_BODY_RETENTION_MS,
        cancelledBodyRetentionMs: env.MAIL_CANCELLED_BODY_RETENTION_MS,
        staleQueuedDays: env.MAIL_STALE_QUEUED_DAYS,
      },
    },
  };
}
