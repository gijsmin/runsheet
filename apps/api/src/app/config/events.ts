import {
  type ConfigContext,
  type InferFields,
  optionalNonEmptyString,
} from "@runsheet/config";
import type { CreatePublisherConfig } from "@runsheet/pubsub";
import { z } from "@runsheet/validation";

export const eventsFields = {
  RUNSHEET_EVENTS_PROVIDER: z.enum(["valkey", "local", "gcp"]).optional(),
  RUNSHEET_VALKEY_URL: optionalNonEmptyString,
  RUNSHEET_STREAM_MAXLEN: z.coerce.number().int().positive().optional(),
  // Retained transitionally so `RUNSHEET_EVENTS_PROVIDER=gcp` still resolves while
  // GCP Pub/Sub is being retired; `GOOGLE_CLOUD_PROJECT` (observability) is the fallback.
  GCP_PROJECT_ID: optionalNonEmptyString,
};

type EventsEnv = InferFields<typeof eventsFields>;

type EventsProvider = "valkey" | "local" | "gcp";

/**
 * Events transport config → `@runsheet/pubsub` {@link CreatePublisherConfig}.
 *
 * Provider selection (fail-fast — never silently fall back to local in production):
 *   - explicit `RUNSHEET_EVENTS_PROVIDER` wins;
 *   - otherwise deployed (NODE_ENV=production) defaults to `valkey`, else `local`;
 *   - `production + local` is rejected;
 *   - `valkey` requires `RUNSHEET_VALKEY_URL`;
 *   - `gcp` requires a project id (transitional).
 *
 * `local` maps to the in-memory provider so dev/test publishing is a safe no-op.
 */
export function buildEvents(
  env: EventsEnv,
  ctx: ConfigContext,
  opts: { googleCloudProject: string | undefined },
): { events: CreatePublisherConfig } {
  const provider: EventsProvider =
    env.RUNSHEET_EVENTS_PROVIDER ?? (ctx.isProduction ? "valkey" : "local");

  if (ctx.isProduction && provider === "local") {
    ctx.addIssue(
      "Local events provider is not allowed in production; set RUNSHEET_EVENTS_PROVIDER=valkey",
      "RUNSHEET_EVENTS_PROVIDER",
    );
  }

  if (provider === "valkey" && !env.RUNSHEET_VALKEY_URL) {
    ctx.addIssue(
      "RUNSHEET_VALKEY_URL must be set when RUNSHEET_EVENTS_PROVIDER is 'valkey'",
      "RUNSHEET_VALKEY_URL",
    );
  }

  const gcpProjectId = env.GCP_PROJECT_ID ?? opts.googleCloudProject;
  if (provider === "gcp" && !gcpProjectId) {
    ctx.addIssue(
      "GCP_PROJECT_ID (or GOOGLE_CLOUD_PROJECT) must be set when RUNSHEET_EVENTS_PROVIDER is 'gcp'",
      "GCP_PROJECT_ID",
    );
  }

  return { events: resolveEventsConfig(provider, env, gcpProjectId) };
}

function resolveEventsConfig(
  provider: EventsProvider,
  env: EventsEnv,
  gcpProjectId: string | undefined,
): CreatePublisherConfig {
  if (provider === "valkey" && env.RUNSHEET_VALKEY_URL) {
    return {
      provider: "valkey",
      valkey: {
        url: env.RUNSHEET_VALKEY_URL,
        ...(env.RUNSHEET_STREAM_MAXLEN !== undefined
          ? { streamMaxLen: env.RUNSHEET_STREAM_MAXLEN }
          : {}),
      },
    };
  }
  if (provider === "gcp" && gcpProjectId) {
    return { provider: "gcp", gcp: { projectId: gcpProjectId } };
  }
  // `local`, or a misconfigured valkey/gcp (already reported above, so config load
  // will throw): in-memory keeps the resolved shape valid and dev/test a no-op.
  return { provider: "in-memory" };
}
