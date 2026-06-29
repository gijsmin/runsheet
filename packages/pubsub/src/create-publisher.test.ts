import { describe, expect, it } from "vitest";
import {
  type CreatePublisherConfig,
  createPublisher,
} from "./create-publisher";
import { UnsupportedPubSubProviderError } from "./errors";
import { ValkeyEventsClient } from "./providers/valkey/valkey-events-client";
import { InMemoryPubSubPublisher } from "./testing/in-memory-publisher";

const VALID_PAYLOAD = {
  workspaceId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  invitationId: "c9bf9e57-1685-4c89-bafb-ff5af830be8a",
};

describe("createPublisher", () => {
  it("returns an in-memory publisher that stores published messages", async () => {
    const publisher = createPublisher({ provider: "in-memory" });

    const result = await publisher.publish(
      "workspaceMemberInvited",
      VALID_PAYLOAD,
    );

    expect(result.messageId).toBeTruthy();
    expect(publisher).toBeInstanceOf(InMemoryPubSubPublisher);
    const inMemory = publisher as InMemoryPubSubPublisher;
    expect(inMemory.messages).toHaveLength(1);
    expect(inMemory.messages[0]?.topicKey).toBe("workspaceMemberInvited");
  });

  it("returns a Valkey publisher without opening a connection", () => {
    // lazyConnect means construction never dials Valkey, so this needs no server.
    const publisher = createPublisher({
      provider: "valkey",
      valkey: { url: "redis://127.0.0.1:6379" },
    });

    expect(publisher).toBeInstanceOf(ValkeyEventsClient);
  });

  it("throws UnsupportedPubSubProviderError for an unknown provider", () => {
    let caught: unknown;
    try {
      createPublisher({
        provider: "redis",
      } as unknown as CreatePublisherConfig);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(UnsupportedPubSubProviderError);
    expect((caught as UnsupportedPubSubProviderError).provider).toBe("redis");
  });
});
