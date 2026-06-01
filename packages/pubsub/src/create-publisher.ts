import { UnsupportedPubSubProviderError } from "./errors";
import { GcpPubSubPublisher } from "./providers/gcp/gcp-publisher";
import type { GcpPubSubPublisherOptions } from "./providers/gcp/types";
import { createInMemoryPubSubPublisher } from "./testing/in-memory-publisher";
import type { PubSubPublisher } from "./types";

/** Configuration for `createPublisher`, discriminated by `provider`. */
export type CreatePublisherConfig =
  | { provider: "gcp"; gcp: GcpPubSubPublisherOptions }
  | { provider: "in-memory" };

/**
 * Builds a provider-agnostic publisher. `"in-memory"` is for tests/local only.
 * Unsupported providers throw `UnsupportedPubSubProviderError`.
 */
export const createPublisher = (
  config: CreatePublisherConfig,
): PubSubPublisher => {
  switch (config.provider) {
    case "gcp":
      return new GcpPubSubPublisher(config.gcp);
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
