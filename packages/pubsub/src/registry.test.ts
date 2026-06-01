import { describe, expect, it } from "vitest";
import { DeliveryPolicy, PubSubChannel, TopicKind } from "./constants";
import { pubsubTopics } from "./registry";

const UUID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

describe("pubsub topic registry", () => {
  describe("emailSendRequested (email.send.requested.v1)", () => {
    const topic = pubsubTopics.emailSendRequested;

    it("is a handled command on the email channel", () => {
      expect(topic.name).toBe("email.send.requested.v1");
      expect(topic.channel).toBe(PubSubChannel.Email);
      expect(topic.kind).toBe(TopicKind.Command);
      expect(topic.deliveryPolicy).toBe(DeliveryPolicy.Handled);
    });

    it("accepts an outboxId alone (account-level emails have no workspace)", () => {
      expect(topic.schema.safeParse({ outboxId: UUID }).success).toBe(true);
    });

    it("accepts an optional workspaceId alongside the outboxId", () => {
      const result = topic.schema.safeParse({
        outboxId: UUID,
        workspaceId: UUID,
      });
      expect(result.success).toBe(true);
    });

    it("rejects a missing or non-uuid outboxId", () => {
      expect(topic.schema.safeParse({}).success).toBe(false);
      expect(topic.schema.safeParse({ outboxId: "not-a-uuid" }).success).toBe(
        false,
      );
    });
  });

  describe("billingActionRequested (billing.action.requested.v1)", () => {
    const topic = pubsubTopics.billingActionRequested;

    it("is a handled, workspace-scoped command", () => {
      expect(topic.name).toBe("billing.action.requested.v1");
      expect(topic.kind).toBe(TopicKind.Command);
      expect(topic.deliveryPolicy).toBe(DeliveryPolicy.Handled);
      // Rides the existing workspace-events channel (no new GCP topic needed).
      expect(topic.channel).toBe(PubSubChannel.WorkspaceEvents);
    });

    it("requires both workspaceId and outboxId", () => {
      expect(
        topic.schema.safeParse({ workspaceId: UUID, outboxId: UUID }).success,
      ).toBe(true);
      expect(topic.schema.safeParse({ workspaceId: UUID }).success).toBe(false);
      expect(topic.schema.safeParse({ outboxId: UUID }).success).toBe(false);
    });
  });
});
