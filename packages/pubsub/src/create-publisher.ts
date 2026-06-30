import { UnsupportedPubSubProviderError } from "./errors";
import type { ValkeyEventsClientOptions } from "./providers/valkey/types";
import { ValkeyEventsClient } from "./providers/valkey/valkey-events-client";
import { createInMemoryPubSubPublisher } from "./testing/in-memory-publisher";
import type { PubSubPublisher } from "./types";

/** Configuration for `createPublisher`, discriminated by `provider`. */
export type CreatePublisherConfig =
  | { provider: "valkey"; valkey: ValkeyEventsClientOptions }
  | { provider: "in-memory" };

/**
 * Builds a provider-agnostic publisher. `"valkey"` is the deployed transport;
 * `"in-memory"` is for tests/local only.
 * Unsupported providers throw `UnsupportedPubSubProviderError`.
 */
export const createPublisher = (
  config: CreatePublisherConfig,
): PubSubPublisher => {
  switch (config.provider) {
    case "valkey":
      return new ValkeyEventsClient(config.valkey);
    case "in-memory":
      return createInMemoryPubSubPublisher();
    default: {
      const unknownProvider = (config as { provider?: unknown }).provider;
      throw new UnsupportedPubSubProviderError(
        typeof unknownProvider === "string" ? unknownProvider : "unknown",
      );
    }
  }
};
