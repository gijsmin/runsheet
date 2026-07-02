import { createRealtimeClient } from "@runsheet/pubsub";
import { env } from "@/app/config";

/**
 * Process-level realtime client singleton. Valkey Pub/Sub when configured; an
 * in-process client otherwise (dev/test, or the transitional GCP config which has
 * no realtime transport), so realtime publishing is a safe no-op locally.
 */
export const realtime = createRealtimeClient(
  env.events.provider === "valkey"
    ? { provider: "valkey", valkey: { url: env.events.valkey.url } }
    : { provider: "in-memory" },
);
