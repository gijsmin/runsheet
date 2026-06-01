import type { PubSub } from "@google-cloud/pubsub";
import { describe, expect, it } from "vitest";
import { decodeEnvelope } from "../../envelope";
import { PubSubValidationError } from "../../errors";
import { GcpPubSubPublisher } from "./gcp-publisher";

const WORKSPACE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const INVITATION_ID = "c9bf9e57-1685-4c89-bafb-ff5af830be8a";
const CORRELATION_ID = "1ee9aa1b-6510-4105-92b9-7171bb2f3089";

const VALID_PAYLOAD = {
  workspaceId: WORKSPACE_ID,
  invitationId: INVITATION_ID,
};

type Captured = {
  name: string;
  data: Buffer;
  attributes: Record<string, string>;
};

const createFakeClient = (
  captured: Captured[],
  messageId = "server-msg-id",
): PubSub =>
  ({
    topic: (name: string) => ({
      publishMessage: (message: {
        data: Buffer;
        attributes: Record<string, string>;
      }) => {
        captured.push({
          name,
          data: message.data,
          attributes: message.attributes,
        });
        return Promise.resolve(messageId);
      },
    }),
  }) as unknown as PubSub;

describe("GcpPubSubPublisher", () => {
  it("publishes the encoded envelope and returns the provider messageId", async () => {
    const captured: Captured[] = [];
    const publisher = new GcpPubSubPublisher({
      projectId: "p",
      pubSubClient: createFakeClient(captured),
    });

    const result = await publisher.publish(
      "workspaceMemberInvited",
      VALID_PAYLOAD,
    );

    expect(result.messageId).toBe("server-msg-id");
    expect(captured).toHaveLength(1);
    expect(decodeEnvelope(captured[0]!.data).payload).toEqual(VALID_PAYLOAD);
  });

  it("publishes to the topic's coarse channel; the event name rides in the envelope", async () => {
    const captured: Captured[] = [];
    const publisher = new GcpPubSubPublisher({
      projectId: "p",
      pubSubClient: createFakeClient(captured),
    });

    await publisher.publish("workspaceMemberInvited", VALID_PAYLOAD);

    const transportTopic = captured[0]!.name;
    const envelopeTopic = decodeEnvelope(captured[0]!.data).topic;
    expect(transportTopic).toBe("workspace-events");
    expect(envelopeTopic).toBe("workspace.member.invited.v1");
  });

  it("sets core attributes and includes provided optional ones", async () => {
    const captured: Captured[] = [];
    const publisher = new GcpPubSubPublisher({
      projectId: "p",
      pubSubClient: createFakeClient(captured),
    });

    await publisher.publish("workspaceMemberInvited", VALID_PAYLOAD, {
      correlationId: CORRELATION_ID,
      workspaceId: WORKSPACE_ID,
    });

    const attributes = captured[0]!.attributes;
    expect(attributes.topic).toBe("workspace.member.invited.v1");
    expect(attributes.schemaVersion).toBe("1");
    expect(attributes.envelopeId).toBeDefined();
    expect(attributes.correlationId).toBe(CORRELATION_ID);
    expect(attributes.workspaceId).toBe(WORKSPACE_ID);
  });

  it("omits correlationId/workspaceId attributes when not supplied", async () => {
    const captured: Captured[] = [];
    const publisher = new GcpPubSubPublisher({
      projectId: "p",
      pubSubClient: createFakeClient(captured),
    });

    await publisher.publish("workspaceMemberInvited", VALID_PAYLOAD);

    const attributes = captured[0]!.attributes;
    expect("correlationId" in attributes).toBe(false);
    expect("workspaceId" in attributes).toBe(false);
  });

  it("rejects an invalid payload before it reaches the client", async () => {
    const captured: Captured[] = [];
    const publisher = new GcpPubSubPublisher({
      projectId: "p",
      pubSubClient: createFakeClient(captured),
    });

    await expect(
      publisher.publish("workspaceMemberInvited", {
        workspaceId: "not-a-uuid",
        invitationId: INVITATION_ID,
      }),
    ).rejects.toBeInstanceOf(PubSubValidationError);
    expect(captured).toHaveLength(0);
  });
});
