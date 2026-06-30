import {
  type ConfigContext,
  type InferFields,
  optionalNonEmptyString,
} from "@runsheet/config";
import type { CreatePublisherConfig } from "@runsheet/pubsub";
import { z } from "@runsheet/validation";

export const eventsFields = {
  RUNSHEET_EVENTS_PROVIDER: z.enum(["valkey", "local"]).optional(),
  RUNSHEET_VALKEY_URL: optionalNonEmptyString,
  RUNSHEET_STREAM_MAXLEN: z.coerce.number().int().positive().optional(),
};

type EventsEnv = InferFields<typeof eventsFields>;

type EventsProvider = "valkey" | "local";

/**
 * Events transport config → `@runsheet/pubsub` {@link CreatePublisherConfig}.
 *
 * Provider selection (fail-fast — never silently fall back to local in production):
 *   - explicit `RUNSHEET_EVENTS_PROVIDER` wins;
 *   - otherwise deployed (NODE_ENV=production) defaults to `valkey`, else `local`;
 *   - `production + local` is rejected;
 *   - `valkey` requires `RUNSHEET_VALKEY_URL`.
 *
 * `local` maps to the in-memory provider so dev/test publishing is a safe no-op.
 */
export function buildEvents(
  env: EventsEnv,
  ctx: ConfigContext,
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

  return { events: resolveEventsConfig(provider, env) };
}

function resolveEventsConfig(
  provider: EventsProvider,
  env: EventsEnv,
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
  // `local`, or a misconfigured valkey (already reported above, so config load
  // will throw): in-memory keeps the resolved shape valid and dev/test a no-op.
  return { provider: "in-memory" };
}
