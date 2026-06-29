import {
  type ConfigContext,
  type InferFields,
  optionalNonEmptyString,
} from "@runsheet/config";
import { z } from "@runsheet/validation";

export const eventsFields = {
  RUNSHEET_EVENTS_PROVIDER: z.enum(["valkey", "local"]).optional(),
  RUNSHEET_VALKEY_URL: optionalNonEmptyString,
};

type EventsEnv = InferFields<typeof eventsFields>;

export type WorkerEventsProvider = "valkey" | "local";

/**
 * Worker events-transport config. The worker CONSUMES Valkey Streams; the
 * in-memory `local` provider is process-local and cannot bridge separate
 * processes, so in local/test the worker simply runs no stream consumer (the
 * DB outbox backstops still drain). Fails fast: production must use `valkey`
 * and supply a URL — never the local provider.
 */
export function buildEvents(
  env: EventsEnv,
  ctx: ConfigContext,
): { events: { provider: WorkerEventsProvider; valkeyUrl: string | null } } {
  const provider: WorkerEventsProvider =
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

  return { events: { provider, valkeyUrl: env.RUNSHEET_VALKEY_URL ?? null } };
}
