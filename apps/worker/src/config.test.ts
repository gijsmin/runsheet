import {
  DEFAULT_LEASE_SECONDS,
  DEFAULT_MAX_ATTEMPTS,
} from "@runsheet/billing/outbox";
import { DEFAULT_OVER_LIMIT_RECONCILIATION_BATCH_SIZE } from "@runsheet/billing/over-limit";
import { coreFields, observabilityFields } from "@runsheet/config";
import { MAIL_WORKER_POLL_INTERVAL_MS } from "@runsheet/email/constants";
import { afterEach, describe, expect, it, vi } from "vitest";
import { billingOutboxFields } from "./config/billing-outbox";
import { databaseFields } from "./config/database";
import { emailWorkerFields } from "./config/email-worker";
import { eventsFields } from "./config/events";
import { healthFields } from "./config/health";
import { OUTBOX_BACKSTOP_DEFAULT_POLL_INTERVAL_MS } from "./config/outbox-backstop";
import { overLimitFields } from "./config/over-limit";
import { stripeFields } from "./config/stripe";

const FIELD_KEYS = Object.keys({
  ...coreFields,
  ...databaseFields,
  ...healthFields,
  ...emailWorkerFields,
  ...stripeFields,
  ...billingOutboxFields,
  ...overLimitFields,
  ...eventsFields,
  ...observabilityFields,
});

const CONFIG_ENV_KEYS = [
  ...FIELD_KEYS,
  ...FIELD_KEYS.map((key) => `WORKER_${key}`),
];

describe("worker config", () => {
  const previous = snapshotEnv();

  afterEach(() => {
    restoreEnv(previous);
    vi.resetModules();
  });

  it("disables outbox processing/validation and the reconciliation loop by default in tests", async () => {
    resetRelevantEnv();
    process.env.NODE_ENV = "test";

    const config = await importConfig();

    expect(config.email.enabled).toBe(false);
    expect(config.billingOutbox.enabled).toBe(false);
    expect(config.overLimitReconciliation.enabled).toBe(false);
    expect(config.email.backstop.enabled).toBe(false);
    expect(config.billingOutbox.backstop.enabled).toBe(false);
  });

  it("enables the outbox durability backstops by default outside tests", async () => {
    resetRelevantEnv();
    process.env.NODE_ENV = "development";

    const config = await importConfig();

    expect(config.email.backstop).toEqual({
      enabled: true,
      pollIntervalMs: OUTBOX_BACKSTOP_DEFAULT_POLL_INTERVAL_MS,
    });
    expect(config.billingOutbox.backstop).toEqual({
      enabled: true,
      pollIntervalMs: OUTBOX_BACKSTOP_DEFAULT_POLL_INTERVAL_MS,
    });
  });

  it("lets the backstop be disabled independently of the push handler", async () => {
    resetRelevantEnv();
    process.env.NODE_ENV = "development";
    process.env.EMAIL_OUTBOX_BACKSTOP_ENABLED = "false";
    process.env.BILLING_OUTBOX_BACKSTOP_ENABLED = "false";

    const config = await importConfig();

    expect(config.email.enabled).toBe(true);
    expect(config.billingOutbox.enabled).toBe(true);
    expect(config.email.backstop.enabled).toBe(false);
    expect(config.billingOutbox.backstop.enabled).toBe(false);
  });

  it("uses legacy in-process false flags as disable overrides", async () => {
    resetRelevantEnv();
    process.env.NODE_ENV = "development";
    process.env.EMAIL_WORKER_ENABLED = "true";
    process.env.MAIL_WORKER_INPROCESS = "false";
    process.env.BILLING_OUTBOX_WORKER_ENABLED = "true";
    process.env.BILLING_OUTBOX_WORKER_INPROCESS = "false";
    process.env.BILLING_OVER_LIMIT_RECONCILIATION_ENABLED = "true";
    process.env.BILLING_OVER_LIMIT_RECONCILIATION_WORKER_INPROCESS = "false";

    const config = await importConfig();

    expect(config.email.enabled).toBe(false);
    expect(config.billingOutbox.enabled).toBe(false);
    expect(config.overLimitReconciliation.enabled).toBe(false);
  });

  // Guards that each group's defaults are wired to the right config keys
  // (one representative field per group is enough to catch a mis-mapping).
  it("maps package defaults onto the right config keys", async () => {
    resetRelevantEnv();
    process.env.NODE_ENV = "development";

    const config = await importConfig();

    expect(config.email.worker.workerPollIntervalMs).toBe(
      MAIL_WORKER_POLL_INTERVAL_MS,
    );
    expect(config.billingOutbox).toMatchObject({
      leaseSeconds: DEFAULT_LEASE_SECONDS,
      maxAttempts: DEFAULT_MAX_ATTEMPTS,
    });
    expect(config.overLimitReconciliation.batchSize).toBe(
      DEFAULT_OVER_LIMIT_RECONCILIATION_BATCH_SIZE,
    );
  });

  it("requires email delivery config in production when the email worker is enabled", async () => {
    resetRelevantEnv();
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgres://example.invalid/runsheet";
    process.env.RUNSHEET_VALKEY_URL = "redis://:test@127.0.0.1:6379";
    process.env.BILLING_OUTBOX_WORKER_ENABLED = "false";
    process.env.BILLING_OVER_LIMIT_RECONCILIATION_ENABLED = "false";

    await expect(importConfig()).rejects.toThrow(
      "MAIL_PROVIDER must be set in production",
    );
  });

  it("allows production email config to be omitted when the email worker is disabled", async () => {
    resetRelevantEnv();
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgres://example.invalid/runsheet";
    process.env.RUNSHEET_VALKEY_URL = "redis://:test@127.0.0.1:6379";
    process.env.EMAIL_WORKER_ENABLED = "false";
    process.env.BILLING_OUTBOX_WORKER_ENABLED = "false";

    const config = await importConfig();

    expect(config.email.enabled).toBe(false);
  });

  it("requires Stripe config in production when the billing outbox worker is enabled", async () => {
    resetRelevantEnv();
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgres://example.invalid/runsheet";
    process.env.RUNSHEET_VALKEY_URL = "redis://:test@127.0.0.1:6379";
    process.env.EMAIL_WORKER_ENABLED = "false";

    await expect(importConfig()).rejects.toThrow(
      "STRIPE_SECRET_KEY must be set to process billing action outbox rows in production",
    );
  });

  it("maps optional logging and telemetry config", async () => {
    resetRelevantEnv();
    process.env.NODE_ENV = "development";
    process.env.LOG_LEVEL = "debug";
    process.env.SENTRY_DSN = "https://public@example.invalid/1";
    process.env.OTEL_EXPORTER_OTLP_ENDPOINT = "https://otel.example.invalid";
    process.env.OTEL_EXPORTER_OTLP_PROTOCOL = "grpc";
    process.env.GOOGLE_CLOUD_PROJECT = "runsheet-prod";
    process.env.K_SERVICE = "runsheet-worker";
    process.env.K_REVISION = "runsheet-worker-00001";

    const config = await importConfig();

    expect(config.logLevel).toBe("debug");
    expect(config.observability).toMatchObject({
      sentry: {
        dsn: "https://public@example.invalid/1",
        release: "runsheet-worker-00001",
      },
      openTelemetry: {
        endpoint: "https://otel.example.invalid",
        protocol: "grpc",
        serviceName: "worker",
        cloudTracePropagation: true,
      },
      googleCloud: {
        projectId: "runsheet-prod",
        serviceName: "runsheet-worker",
        serviceVersion: "runsheet-worker-00001",
      },
    });
  });

  it("maps the Valkey events transport config", async () => {
    resetRelevantEnv();
    process.env.NODE_ENV = "development";
    process.env.RUNSHEET_EVENTS_PROVIDER = "valkey";
    process.env.RUNSHEET_VALKEY_URL = "redis://:dev@127.0.0.1:6379";

    const config = await importConfig();

    expect(config.events).toEqual({
      provider: "valkey",
      valkeyUrl: "redis://:dev@127.0.0.1:6379",
    });
  });

  it("defaults the events provider to local outside production", async () => {
    resetRelevantEnv();
    process.env.NODE_ENV = "development";

    const config = await importConfig();

    expect(config.events).toEqual({ provider: "local", valkeyUrl: null });
  });

  it("does not enable Google Cloud trace propagation when B3 is configured", async () => {
    resetRelevantEnv();
    process.env.NODE_ENV = "development";
    process.env.OTEL_EXPORTER_OTLP_ENDPOINT = "https://otel.example.invalid";
    process.env.K_SERVICE = "runsheet-worker";
    process.env.OTEL_PROPAGATORS = "tracecontext, baggage, B3";

    const config = await importConfig();

    expect(config.observability.openTelemetry).toMatchObject({
      cloudTracePropagation: false,
    });
  });
});

const importConfig = async () => {
  vi.resetModules();
  return (await import("./config")).env;
};

const resetRelevantEnv = (): void => {
  for (const key of CONFIG_ENV_KEYS) {
    delete process.env[key];
  }
};

const snapshotEnv = (): Array<[key: string, value: string | undefined]> =>
  CONFIG_ENV_KEYS.map((key) => [key, process.env[key]]);

const restoreEnv = (snapshot: Array<[string, string | undefined]>): void => {
  for (const [key, value] of snapshot) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
};
