import { z } from "@runsheet/validation";

/**
 * Trimmed, non-empty string that is optional: whitespace-only or empty values
 * coerce to `undefined` (so they fall through to a default or stay unset).
 */
export const optionalNonEmptyString = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().min(1).optional(),
);

/** `"true"`/`"false"` → `boolean`, or `undefined` when the env var is unset. */
export const optionalBoolean = z
  .enum(["true", "false"])
  .optional()
  .transform((value) => (value === undefined ? undefined : value === "true"));

/** Core fields shared by every service. `NODE_ENV` drives the env-mode flags. */
export const coreFields = {
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  // Public, human-readable build version (CalVer, e.g. "2026.06.28") injected at
  // image build time by CI. Unset in local/dev builds, so it falls through to
  // `undefined` and callers omit it from public responses.
  APP_VERSION: optionalNonEmptyString,
  // Pino levels (mirror LogLevel in @runsheet/observability), kept inline so
  // this widely-imported surface stays decoupled from the observability package.
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .optional(),
};

/** Postgres connection string; required-in-production checks live per service. */
export const databaseUrlField = {
  DATABASE_URL: optionalNonEmptyString,
};

/**
 * Observability env fields shared by all services. The parsed shape is
 * structurally assignable to `ObservabilityEnv` from `@runsheet/observability`,
 * so a service can pass its parsed env straight to `resolveObservabilityOptions`.
 */
export const observabilityFields = {
  OTEL_EXPORTER_OTLP_ENDPOINT: optionalNonEmptyString,
  OTEL_EXPORTER_OTLP_PROTOCOL: z.enum(["http/protobuf", "grpc"]).optional(),
  OTEL_RESOURCE_ATTRIBUTES: optionalNonEmptyString,
  OTEL_TRACES_SAMPLER: z
    .enum([
      "always_on",
      "always_off",
      "traceidratio",
      "parentbased_traceidratio",
    ])
    .optional(),
  OTEL_TRACES_SAMPLER_ARG: optionalNonEmptyString,
};

/** Stripe secret key; format is checked via `validateStripeSecretKeyFormat`. */
export const stripeSecretField = {
  STRIPE_SECRET_KEY: optionalNonEmptyString,
};
