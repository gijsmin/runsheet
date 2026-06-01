import { describe, expect, it, vi } from "vitest";
import { PubSubValidationError } from "../errors";
import type { PubSubHandlers, ReceivedMessage } from "../types";
import { createInMemoryPubSubPublisher } from "./in-memory-publisher";

const WORKSPACE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const INVITATION_ID = "c9bf9e57-1685-4c89-bafb-ff5af830be8a";
const IDEMPOTENCY_KEY = "8f14e45f-ceea-467a-9ba3-6b3f1c2d4e5a";

const PAYLOAD = { workspaceId: WORKSPACE_ID, invitationId: INVITATION_ID };

describe("InMemoryPubSubPublisher", () => {
  it("stores published envelopes and returns the envelope id", async () => {
    const publisher = createInMemoryPubSubPublisher();

    const result = await publisher.publish("workspaceMemberInvited", PAYLOAD);

    expect(publisher.messages).toHaveLength(1);
    expect(publisher.messages[0]?.topicKey).toBe("workspaceMemberInvited");
    expect(publisher.messages[0]?.envelope.payload).toEqual(PAYLOAD);
    expect(result.messageId).toBe(publisher.messages[0]?.envelope.id);
  });

  it("validates payloads the same way the real publisher does", async () => {
    const publisher = createInMemoryPubSubPublisher();

    await expect(
      publisher.publish("workspaceMemberInvited", {
        workspaceId: "not-a-uuid",
        invitationId: INVITATION_ID,
      }),
    ).rejects.toBeInstanceOf(PubSubValidationError);
    expect(publisher.messages).toHaveLength(0);
  });

  it("uses idempotencyKey as the envelope id", async () => {
    const publisher = createInMemoryPubSubPublisher();

    await publisher.publish("workspaceMemberInvited", PAYLOAD, {
      idempotencyKey: IDEMPOTENCY_KEY,
    });

    expect(publisher.messages[0]?.envelope.id).toBe(IDEMPOTENCY_KEY);
  });

  it("omits optional metadata that was not supplied", async () => {
    const publisher = createInMemoryPubSubPublisher();

    await publisher.publish("workspaceMemberInvited", PAYLOAD);

    const metadata = publisher.messages[0]?.envelope.metadata;
    expect(metadata && "correlationId" in metadata).toBe(false);
  });

  it("reset() clears stored messages", async () => {
    const publisher = createInMemoryPubSubPublisher();

    await publisher.publish("workspaceMemberInvited", PAYLOAD);
    publisher.reset();

    expect(publisher.messages).toHaveLength(0);
  });

  it("dispatchTo() drives the matching handler", async () => {
    const publisher = createInMemoryPubSubPublisher();
    await publisher.publish("workspaceMemberInvited", PAYLOAD);

    const handler = vi.fn(
      async (_m: ReceivedMessage<"workspaceMemberInvited">) => {},
    );
    const handlers: PubSubHandlers = { workspaceMemberInvited: handler };

    await publisher.dispatchTo(handlers);

    expect(handler).toHaveBeenCalledTimes(1);
  });
});
