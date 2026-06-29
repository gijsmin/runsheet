import { createRealtimeClient, type RealtimeClient } from "@runsheet/pubsub";
import { env } from "@/app/config";

/**
 * Process-level realtime client singleton. Valkey Pub/Sub when configured; an
 * in-process client otherwise (dev/test, or the transitional GCP config which has
 * no realtime transport), so realtime publishing is a safe no-op locally.
 */
export const realtime = createRealtimeClientFromEnv();

function createRealtimeClientFromEnv(): RealtimeClient {
  if (env.events.provider === "valkey") {
    return createRealtimeClient({
      provider: "valkey",
      valkey: { url: env.events.valkey.url },
    });
  }
  return createRealtimeClient({ provider: "in-memory" });
}
