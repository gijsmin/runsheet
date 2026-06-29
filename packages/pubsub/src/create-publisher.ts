import { UnsupportedPubSubProviderError } from "./errors";
import { GcpPubSubPublisher } from "./providers/gcp/gcp-publisher";
import type { GcpPubSubPublisherOptions } from "./providers/gcp/types";
import type { ValkeyEventsClientOptions } from "./providers/valkey/types";
import { ValkeyEventsClient } from "./providers/valkey/valkey-events-client";
import { createInMemoryPubSubPublisher } from "./testing/in-memory-publisher";
import type { PubSubPublisher } from "./types";

/** Configuration for `createPublisher`, discriminated by `provider`. */
export type CreatePublisherConfig =
  | { provider: "gcp"; gcp: GcpPubSubPublisherOptions }
  | { provider: "valkey"; valkey: ValkeyEventsClientOptions }
  | { provider: "in-memory" };

/**
 * Builds a provider-agnostic publisher. `"valkey"` is the deployed transport;
 * `"in-memory"` is for tests/local only; `"gcp"` is retained transitionally.
 * Unsupported providers throw `UnsupportedPubSubProviderError`.
 */
export const createPublisher = (
  config: CreatePublisherConfig,
): PubSubPublisher => {
  switch (config.provider) {
    case "gcp":
      return new GcpPubSubPublisher(config.gcp);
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
