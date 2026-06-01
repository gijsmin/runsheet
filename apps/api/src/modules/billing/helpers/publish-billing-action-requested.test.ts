import { logger } from "@runsheet/observability";
import type { PubSubPublisher } from "@runsheet/pubsub";
import { createInMemoryPubSubPublisher } from "@runsheet/pubsub/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { publishBillingActionRequested } from "@/modules/billing/helpers/publish-billing-action-requested";

const WORKSPACE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const OUTBOX_ID = "c9bf9e57-1685-4c89-bafb-ff5af830be8a";
const CORRELATION_ID = "1ee9aa1b-6510-4105-92b9-7171bb2f3089";

describe("publishBillingActionRequested", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("publishes billing.action.requested.v1 with workspaceId + outboxId", async () => {
    const pub = createInMemoryPubSubPublisher();

    await publishBillingActionRequested(pub, {
      workspaceId: WORKSPACE_ID,
      outboxId: OUTBOX_ID,
      correlationId: CORRELATION_ID,
    });

    expect(pub.messages).toHaveLength(1);
    const [message] = pub.messages;
    expect(message?.topicKey).toBe("billingActionRequested");
    expect(message?.envelope.topic).toBe("billing.action.requested.v1");
    expect(message?.envelope.payload).toEqual({
      workspaceId: WORKSPACE_ID,
      outboxId: OUTBOX_ID,
    });
    expect(message?.envelope.metadata.workspaceId).toBe(WORKSPACE_ID);
    expect(message?.envelope.metadata.correlationId).toBe(CORRELATION_ID);
  });

  it("swallows publish errors and resolves to undefined (outbox is durable)", async () => {
    const warnSpy = vi.spyOn(logger, "warn").mockImplementation(() => logger);
    const throwing = {
      publish: () => Promise.reject(new Error("boom")),
    } as unknown as PubSubPublisher;

    await expect(
      publishBillingActionRequested(throwing, {
        workspaceId: WORKSPACE_ID,
        outboxId: OUTBOX_ID,
      }),
    ).resolves.toBeUndefined();

    expect(warnSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        event: "pubsub.publish_failed",
        topic: "billing.action.requested.v1",
        outboxId: OUTBOX_ID,
        workspaceId: WORKSPACE_ID,
        manualRecoveryRequired: true,
      }),
    );
  });
});
