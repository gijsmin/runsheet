import { describe, expect, it, vi } from "vitest";
import { dispatchMessage, interpretEnvelope } from "./consumer";
import { createEnvelope, encodeEnvelope } from "./envelope";
import { buildValidatedEnvelope } from "./publisher";
import type { PubSubTopicKey } from "./registry";
import type { ReceivedMessage } from "./types";

const WORKSPACE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const INVITATION_ID = "c9bf9e57-1685-4c89-bafb-ff5af830be8a";

const VALID_PAYLOAD = {
  workspaceId: WORKSPACE_ID,
  invitationId: INVITATION_ID,
};

describe("interpretEnvelope", () => {
  it("returns an ok result with a typed message and delivery context", () => {
    const env = buildValidatedEnvelope("workspaceMemberInvited", VALID_PAYLOAD);
    const result = interpretEnvelope(encodeEnvelope(env), {
      deliveryAttempt: 3,
      providerMessageId: "pm-1",
    });

    expect(result.status).toBe("ok");
    if (result.status !== "ok") {
      throw new Error("expected ok");
    }
    expect(result.message.topic).toBe("workspaceMemberInvited");
    expect(result.message.payload).toEqual(VALID_PAYLOAD);
    expect(result.message.metadata.deliveryAttempt).toBe(3);
    expect(result.message.metadata.providerMessageId).toBe("pm-1");
  });

  it("returns decode_error for non-JSON input", () => {
    const result = interpretEnvelope("not json");
    expect(result.status).toBe("decode_error");
  });

  it("returns unknown_topic for an unregistered topic name", () => {
    const env = createEnvelope({
      topicName: "does.not.exist.v1",
      schemaVersion: 1,
      payload: {},
    });

    const result = interpretEnvelope(encodeEnvelope(env));
    expect(result.status).toBe("unknown_topic");
    if (result.status !== "unknown_topic") {
      throw new Error("expected unknown_topic");
    }
    expect(result.topic).toBe("does.not.exist.v1");
  });

  it("returns invalid_payload for a known topic with a bad payload", () => {
    const env = createEnvelope({
      topicName: "workspace.member.invited.v1",
      schemaVersion: 1,
      payload: { workspaceId: "x" },
    });

    const result = interpretEnvelope(encodeEnvelope(env));
    expect(result.status).toBe("invalid_payload");
    if (result.status !== "invalid_payload") {
      throw new Error("expected invalid_payload");
    }
    expect(result.topic).toBe("workspace.member.invited.v1");
    expect(result.error.issues.length).toBeGreaterThan(0);
  });
});

describe("dispatchMessage", () => {
  const buildMessage = (): ReceivedMessage<PubSubTopicKey> => {
    const env = buildValidatedEnvelope("workspaceMemberInvited", VALID_PAYLOAD);
    const result = interpretEnvelope(encodeEnvelope(env));
    if (result.status !== "ok") {
      throw new Error("expected ok");
    }
    return result.message;
  };

  it("invokes the matching handler and returns handled", async () => {
    const handler = vi.fn(
      async (_m: ReceivedMessage<"workspaceMemberInvited">) => {},
    );
    const message = buildMessage();

    const outcome = await dispatchMessage(
      { workspaceMemberInvited: handler },
      message,
    );

    expect(outcome).toBe("handled");
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(message);
  });

  it("returns no_handler when no handler is registered", async () => {
    const outcome = await dispatchMessage({}, buildMessage());
    expect(outcome).toBe("no_handler");
  });

  it("propagates a throwing handler's rejection", async () => {
    const handler = vi.fn(
      async (_m: ReceivedMessage<"workspaceMemberInvited">) => {
        throw new Error("handler boom");
      },
    );

    await expect(
      dispatchMessage({ workspaceMemberInvited: handler }, buildMessage()),
    ).rejects.toThrow("handler boom");
  });
});
