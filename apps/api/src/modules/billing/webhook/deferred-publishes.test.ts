import type { BillingActionOutbox } from "@runsheet/database";
import { createInMemoryPubSubPublisher } from "@runsheet/pubsub/testing";
import { describe, expect, it } from "vitest";
import {
  collectBillingActionTrigger,
  collectEmailTrigger,
  type DeferredOutboxPublish,
  publishDeferredOutboxTriggers,
} from "./deferred-publishes";

const WORKSPACE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const OUTBOX_ID = "c9bf9e57-1685-4c89-bafb-ff5af830be8a";

describe("webhook deferred outbox triggers", () => {
  it("collects a billing action trigger from the outbox row", () => {
    const deferred: DeferredOutboxPublish[] = [];

    collectBillingActionTrigger(deferred, {
      id: OUTBOX_ID,
      workspaceId: WORKSPACE_ID,
    } as unknown as BillingActionOutbox);

    expect(deferred).toEqual([
      { kind: "billing", workspaceId: WORKSPACE_ID, outboxId: OUTBOX_ID },
    ]);
  });

  it("collects an email trigger only when the row was actually queued", () => {
    const deferred: DeferredOutboxPublish[] = [];

    collectEmailTrigger(deferred, WORKSPACE_ID, {
      status: "queued",
      id: OUTBOX_ID,
      deduped: false,
    });
    collectEmailTrigger(deferred, WORKSPACE_ID, null);
    collectEmailTrigger(deferred, WORKSPACE_ID, {
      status: "skipped",
      reason: "preference_disabled",
    });

    expect(deferred).toEqual([
      { kind: "email", workspaceId: WORKSPACE_ID, outboxId: OUTBOX_ID },
    ]);
  });

  it("publishes each collected trigger to its matching topic after commit", async () => {
    const pub = createInMemoryPubSubPublisher();
    const deferred: DeferredOutboxPublish[] = [
      { kind: "email", workspaceId: WORKSPACE_ID, outboxId: OUTBOX_ID },
      { kind: "billing", workspaceId: WORKSPACE_ID, outboxId: OUTBOX_ID },
    ];

    await publishDeferredOutboxTriggers(pub, deferred, {
      correlationId: "evt-1",
    });

    expect(pub.messages.map((message) => message.topicKey)).toEqual([
      "emailSendRequested",
      "billingActionRequested",
    ]);
    expect(pub.messages[0]?.envelope.payload).toEqual({
      outboxId: OUTBOX_ID,
      workspaceId: WORKSPACE_ID,
    });
    expect(pub.messages[1]?.envelope.payload).toEqual({
      workspaceId: WORKSPACE_ID,
      outboxId: OUTBOX_ID,
    });
  });
});
