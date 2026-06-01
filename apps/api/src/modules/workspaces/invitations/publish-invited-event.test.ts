import { logger } from "@runsheet/observability";
import type { PubSubPublisher } from "@runsheet/pubsub";
import { createInMemoryPubSubPublisher } from "@runsheet/pubsub/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { publishWorkspaceMemberInvited } from "@/modules/workspaces/invitations/publish-invited-event";

const WORKSPACE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const INVITATION_ID = "c9bf9e57-1685-4c89-bafb-ff5af830be8a";
const ACTOR_ID = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
const CORRELATION_ID = "1ee9aa1b-6510-4105-92b9-7171bb2f3089";

describe("publishWorkspaceMemberInvited", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("publishes the workspaceMemberInvited topic with payload and metadata", async () => {
    const pub = createInMemoryPubSubPublisher();

    await publishWorkspaceMemberInvited(pub, {
      workspaceId: WORKSPACE_ID,
      invitationId: INVITATION_ID,
      correlationId: CORRELATION_ID,
      actorId: ACTOR_ID,
    });

    expect(pub.messages).toHaveLength(1);
    const [message] = pub.messages;
    expect(message?.topicKey).toBe("workspaceMemberInvited");
    expect(message?.envelope.topic).toBe("workspace.member.invited.v1");
    expect(message?.envelope.payload).toEqual({
      workspaceId: WORKSPACE_ID,
      invitationId: INVITATION_ID,
    });
    expect(message?.envelope.metadata.workspaceId).toBe(WORKSPACE_ID);
    expect(message?.envelope.metadata.correlationId).toBe(CORRELATION_ID);
    expect(message?.envelope.metadata.actorId).toBe(ACTOR_ID);
  });

  it("swallows publish errors and resolves to undefined", async () => {
    const warnSpy = vi.spyOn(logger, "warn").mockImplementation(() => logger);
    const throwing = {
      publish: () => Promise.reject(new Error("boom")),
    } as unknown as PubSubPublisher;

    await expect(
      publishWorkspaceMemberInvited(throwing, {
        workspaceId: WORKSPACE_ID,
        invitationId: INVITATION_ID,
      }),
    ).resolves.toBeUndefined();

    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        event: "pubsub.publish_failed",
        topic: "workspace.member.invited.v1",
      }),
    );
  });

  it("omits correlationId and actorId from metadata when not provided", async () => {
    const pub = createInMemoryPubSubPublisher();

    await publishWorkspaceMemberInvited(pub, {
      workspaceId: WORKSPACE_ID,
      invitationId: INVITATION_ID,
    });

    expect(pub.messages).toHaveLength(1);
    const [message] = pub.messages;
    expect(message?.envelope.metadata.workspaceId).toBe(WORKSPACE_ID);
    expect(message?.envelope.metadata).not.toHaveProperty("correlationId");
    expect(message?.envelope.metadata).not.toHaveProperty("actorId");
  });
});
