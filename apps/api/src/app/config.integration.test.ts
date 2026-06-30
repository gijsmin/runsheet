import { coreFields, observabilityFields } from "@runsheet/config";
import { describe, expect, it, vi } from "vitest";
import { authFields } from "./config/auth";
import { dashboardFields } from "./config/dashboard";
import { databaseFields } from "./config/database";
import { eventsFields } from "./config/events";
import { googleOAuthFields } from "./config/google-oauth";
import { serverFields } from "./config/server";
import { storageFields } from "./config/storage";
import { stripeFields } from "./config/stripe";

const APP_CONFIG_FIELD_KEYS = Object.keys({
  ...coreFields,
  ...serverFields,
  ...databaseFields,
  ...dashboardFields,
  ...authFields,
  ...googleOAuthFields,
  ...storageFields,
  ...stripeFields,
  ...eventsFields,
  ...observabilityFields,
});

const EMAIL_CONFIG_ENV_KEYS = [
  "MAIL_FROM_ADDRESS",
  "MAIL_FROM_NAME",
  "MAIL_REPLY_TO",
  "MAIL_RECIPIENT_HASH_SECRET",
  "MAIL_INTERNAL_HMAC_SECRET",
  "MAIL_PUBLIC_API_ORIGIN",
  "MAIL_OUTBOX_BODY_ENCRYPTION_KEY",
];

const CURRENT_CONFIG_ENV_KEYS = [
  ...APP_CONFIG_FIELD_KEYS,
  ...EMAIL_CONFIG_ENV_KEYS,
];

describe("transport hardening (production config)", () => {
  it("requires S3 storage env when NODE_ENV=production", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();
    delete process.env.S3_BUCKET;
    delete process.env.S3_ACCESS_KEY_ID;
    delete process.env.S3_SECRET_ACCESS_KEY;

    vi.resetModules();
    try {
      await expect(import("@/app/config")).rejects.toThrow(
        "S3_BUCKET must be set to a non-empty value in production",
      );
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("requires S3_PUBLIC_BASE_URL when NODE_ENV=production", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();
    delete process.env.S3_PUBLIC_BASE_URL;

    vi.resetModules();
    try {
      await expect(import("@/app/config")).rejects.toThrow(
        "S3_PUBLIC_BASE_URL must be set to a non-empty value in production",
      );
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("requires TOKEN_SECRET when NODE_ENV=production", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();
    delete process.env.TOKEN_SECRET;

    vi.resetModules();
    try {
      await expect(import("@/app/config")).rejects.toThrow(
        "TOKEN_SECRET must be set to a non-empty value in production",
      );
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("requires TOKEN_SECRET to be long enough when NODE_ENV=production", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();
    process.env.TOKEN_SECRET = "too-short";

    vi.resetModules();
    try {
      await expect(import("@/app/config")).rejects.toThrow(
        "TOKEN_SECRET must be at least 32 characters in production",
      );
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("requires a public DASHBOARD_ORIGIN when NODE_ENV=production", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();
    delete process.env.DASHBOARD_ORIGIN;

    vi.resetModules();
    try {
      await expect(import("@/app/config")).rejects.toThrow(
        "DASHBOARD_ORIGIN must be set to at least one public http(s) origin in production",
      );
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("requires Google OAuth credentials when NODE_ENV=production", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();
    delete process.env.GOOGLE_CLIENT_ID;

    vi.resetModules();
    try {
      await expect(import("@/app/config")).rejects.toThrow(
        "GOOGLE_CLIENT_ID must be set in production",
      );
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("requires Stripe Checkout env when NODE_ENV=production", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();
    delete process.env.STRIPE_PRICE_PRO_MONTHLY;

    vi.resetModules();
    try {
      await expect(import("@/app/config")).rejects.toThrow(
        "STRIPE_PRICE_PRO_MONTHLY must be set to enable Stripe Billing in production",
      );
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("requires Stripe webhook secret when NODE_ENV=production", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();
    delete process.env.STRIPE_WEBHOOK_SECRET;

    vi.resetModules();
    try {
      await expect(import("@/app/config")).rejects.toThrow(
        "STRIPE_WEBHOOK_SECRET must be set to enable Stripe Billing in production",
      );
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("rejects malformed Stripe secret keys when configured", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();
    process.env.STRIPE_SECRET_KEY = "not-a-secret-key";

    vi.resetModules();
    try {
      await expect(import("@/app/config")).rejects.toThrow(
        "STRIPE_SECRET_KEY must start with sk_test_ or sk_live_",
      );
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("rejects localhost Google OAuth redirect URIs in production", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();
    process.env.GOOGLE_OAUTH_REDIRECT_URI =
      "http://localhost:3000/auth/oauth/google/callback";

    vi.resetModules();
    try {
      await expect(import("@/app/config")).rejects.toThrow(
        "GOOGLE_OAUTH_REDIRECT_URI must use https in production",
      );
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("disables introspection when NODE_ENV=production", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();

    vi.resetModules();
    try {
      const { createAppContext } = await import("@/app/app-context");
      const { buildApp } = await import("@/app/build-app");
      const ctx = createAppContext();
      const app = await buildApp(ctx);
      try {
        const response = await app.inject({
          method: "POST",
          url: "/graphql",
          headers: { "content-type": "application/json" },
          payload: JSON.stringify({
            query: "query Introspect { __schema { types { name } } }",
          }),
        });
        const body = response.json() as {
          data?: { __schema?: unknown };
          errors?: Array<{ message: string }>;
        };
        expect(body.data?.__schema).toBeUndefined();
        expect(body.errors?.length ?? 0).toBeGreaterThan(0);
      } finally {
        await app.close();
        await ctx.db.closeDb();
      }
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  }, 20_000);

  it("requires MAIL_FROM_ADDRESS when NODE_ENV=production", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();
    delete process.env.MAIL_FROM_ADDRESS;

    vi.resetModules();
    try {
      await expect(import("@/app/config")).rejects.toThrow(
        "MAIL_FROM_ADDRESS must be set in production",
      );
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("requires MAIL_OUTBOX_BODY_ENCRYPTION_KEY when NODE_ENV=production", async () => {
    const previous = snapshotEnv();
    setCompleteProductionEnv();
    delete process.env.MAIL_OUTBOX_BODY_ENCRYPTION_KEY;

    vi.resetModules();
    try {
      await expect(import("@/app/config")).rejects.toThrow(
        "MAIL_OUTBOX_BODY_ENCRYPTION_KEY must be set in production",
      );
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("maps optional Sentry and OpenTelemetry config", async () => {
    const previous = snapshotEnv();
    process.env.NODE_ENV = "development";
    process.env.SENTRY_DSN = "https://public@example.invalid/1";
    process.env.OTEL_EXPORTER_OTLP_ENDPOINT = "https://otel.example.invalid";
    process.env.OTEL_EXPORTER_OTLP_PROTOCOL = "grpc";
    process.env.GOOGLE_CLOUD_PROJECT = "runsheet-prod";
    process.env.K_SERVICE = "runsheet-api";
    process.env.K_REVISION = "runsheet-api-00001";

    vi.resetModules();
    try {
      const { env } = await import("@/app/config");

      expect(env.observability).toMatchObject({
        sentry: {
          dsn: "https://public@example.invalid/1",
          release: "runsheet-api-00001",
        },
        openTelemetry: {
          endpoint: "https://otel.example.invalid",
          protocol: "grpc",
          serviceName: "api",
          cloudTracePropagation: true,
        },
        googleCloud: {
          projectId: "runsheet-prod",
          serviceName: "runsheet-api",
          serviceVersion: "runsheet-api-00001",
        },
      });
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("does not enable Google Cloud trace propagation when B3 is configured", async () => {
    const previous = snapshotEnv();
    process.env.NODE_ENV = "development";
    process.env.OTEL_EXPORTER_OTLP_ENDPOINT = "https://otel.example.invalid";
    process.env.K_SERVICE = "runsheet-api";
    process.env.OTEL_PROPAGATORS = "tracecontext, baggage, B3Multi";

    vi.resetModules();
    try {
      const { env } = await import("@/app/config");

      expect(env.observability.openTelemetry).toMatchObject({
        cloudTracePropagation: false,
      });
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });

  it("maps events publisher config and gcp project fallback", async () => {
    const previous = snapshotEnv();
    process.env.NODE_ENV = "development";
    process.env.RUNSHEET_EVENTS_PROVIDER = "gcp";
    process.env.GOOGLE_CLOUD_PROJECT = "runsheet-prod";

    vi.resetModules();
    try {
      const { env } = await import("@/app/config");

      expect(env.events).toEqual({
        provider: "gcp",
        gcp: { projectId: "runsheet-prod" },
      });
    } finally {
      restoreEnv(previous);
      vi.resetModules();
    }
  });
});

const snapshotEnv = (): Array<[key: string, value: string | undefined]> =>
  CURRENT_CONFIG_ENV_KEYS.map((key) => [key, process.env[key]]);

const restoreEnv = (snapshot: Array<[string, string | undefined]>): void => {
  for (const [key, value] of snapshot) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
};

const setCompleteProductionEnv = (): void => {
  process.env.NODE_ENV = "production";
  process.env.TOKEN_SECRET = "prod-test-token-secret-32-chars-min!!";
  process.env.EMAIL_CHANGE_CANCEL_TOKEN_SECRET =
    "prod-test-email-change-cancel-secret-32";
  process.env.DASHBOARD_ORIGIN = "https://app.example.invalid";
  process.env.EXTERNAL_ORIGIN = "https://briefing.example.invalid";
  process.env.DATABASE_URL = "postgres://example.invalid/runsheet";
  process.env.RUNSHEET_EVENTS_PROVIDER = "valkey";
  process.env.RUNSHEET_VALKEY_URL = "redis://:prod-test@127.0.0.1:6379";
  process.env.S3_BUCKET = "prod-test-bucket";
  process.env.S3_ACCESS_KEY_ID = "prod-test-access-key";
  process.env.S3_SECRET_ACCESS_KEY = "prod-test-secret-key";
  process.env.S3_PUBLIC_BASE_URL = "https://files.runsheet.example";
  process.env.MAIL_FROM_ADDRESS = "no-reply@example.invalid";
  process.env.MAIL_RECIPIENT_HASH_SECRET = "prod-test-recipient-hash-secret-32";
  process.env.MAIL_INTERNAL_HMAC_SECRET = "prod-test-mail-hmac-secret-32-chars";
  process.env.MAIL_PUBLIC_API_ORIGIN = "https://api.runsheet.example";
  process.env.MAIL_OUTBOX_BODY_ENCRYPTION_KEY =
    "ZGV2LW9ubHktaW5zZWN1cmUtb3V0Ym94LWtleS0zMmI";
  process.env.GOOGLE_CLIENT_ID = "prod-google-client-id";
  process.env.GOOGLE_CLIENT_SECRET = "prod-google-client-secret";
  process.env.GOOGLE_OAUTH_REDIRECT_URI =
    "https://api.example.invalid/auth/oauth/google/callback";
  process.env.STRIPE_SECRET_KEY = "sk_test_prod_config_fixture";
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_prod_config_fixture";
  process.env.STRIPE_PRICE_PRO_MONTHLY = "price_pro_monthly";
  process.env.STRIPE_PRICE_PRO_YEARLY = "price_pro_yearly";
  process.env.STRIPE_PRICE_SCALE_MONTHLY = "price_scale_monthly";
  process.env.STRIPE_PRICE_SCALE_YEARLY = "price_scale_yearly";
};
