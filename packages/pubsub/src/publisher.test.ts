import { describe, expect, it } from "vitest";
import { PubSubValidationError, UnknownPubSubTopicError } from "./errors";
import { buildValidatedEnvelope } from "./publisher";
import type { PubSubTopicKey } from "./registry";

const WORKSPACE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const INVITATION_ID = "c9bf9e57-1685-4c89-bafb-ff5af830be8a";
const IDEMPOTENCY_KEY = "8f14e45f-ceea-467a-9ba3-6b3f1c2d4e5a";

const VALID_PAYLOAD = {
  workspaceId: WORKSPACE_ID,
  invitationId: INVITATION_ID,
};

describe("buildValidatedEnvelope", () => {
  it("builds an envelope with the unprefixed topic name and preserved payload", () => {
    const env = buildValidatedEnvelope("workspaceMemberInvited", VALID_PAYLOAD);

    expect(env.topic).toBe("workspace.member.invited.v1");
    expect(env.payload).toEqual(VALID_PAYLOAD);
    expect(env.metadata.schemaVersion).toBe(1);
  });

  it("throws PubSubValidationError when the payload fails validation", () => {
    let caught: unknown;
    try {
      buildValidatedEnvelope("workspaceMemberInvited", {
        workspaceId: "not-a-uuid",
        invitationId: INVITATION_ID,
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(PubSubValidationError);
    const err = caught as PubSubValidationError;
    expect(err.topicName).toBe("workspace.member.invited.v1");
    expect(err.topicKey).toBe("workspaceMemberInvited");
    expect(err.issues.length).toBeGreaterThan(0);
  });

  it("throws UnknownPubSubTopicError for an unknown topic key", () => {
    let caught: unknown;
    try {
      buildValidatedEnvelope(
        "nope" as unknown as PubSubTopicKey,
        VALID_PAYLOAD,
      );
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(UnknownPubSubTopicError);
    expect((caught as UnknownPubSubTopicError).topic).toBe("nope");
  });

  it("uses the idempotencyKey option as the envelope id", () => {
    const env = buildValidatedEnvelope(
      "workspaceMemberInvited",
      VALID_PAYLOAD,
      {
        idempotencyKey: IDEMPOTENCY_KEY,
      },
    );

    expect(env.id).toBe(IDEMPOTENCY_KEY);
  });
});
