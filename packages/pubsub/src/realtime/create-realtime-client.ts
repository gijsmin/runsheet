import { UnsupportedPubSubProviderError } from "../errors";
import type { ValkeyLogger } from "../providers/valkey/types";
import { ValkeyRealtimeClient } from "../providers/valkey/valkey-realtime-client";
import { LocalRealtimeClient } from "./local-realtime-client";
import type { RealtimeClient } from "./types";

/** Configuration for `createRealtimeClient`, discriminated by `provider`. */
export type CreateRealtimeClientConfig =
  | { provider: "valkey"; valkey: { url: string }; logger?: ValkeyLogger }
  | { provider: "in-memory" };

/**
 * Builds a realtime fan-out client. `"valkey"` is the deployed transport (Pub/Sub);
 * `"in-memory"` is the process-local fallback for dev/test. There is no GCP realtime
 * provider — realtime is new and Valkey-only.
 */
export const createRealtimeClient = (
  config: CreateRealtimeClientConfig,
): RealtimeClient => {
  switch (config.provider) {
    case "valkey":
      return new ValkeyRealtimeClient(config.valkey.url, config.logger);
    case "in-memory":
      return new LocalRealtimeClient();
    default: {
      const unknownProvider = (config as { provider?: unknown }).provider;
      throw new UnsupportedPubSubProviderError(
        typeof unknownProvider === "string" ? unknownProvider : "unknown",
      );
    }
  }
};
