import Fastify, { type FastifyInstance } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createEnvelope, encodeEnvelope } from "../../envelope";
import type { PubSubHandlers, ReceivedMessage } from "../../types";
import { registerGcpPubSubPushRoute } from "./gcp-push-route";

const WORKSPACE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const INVITATION_ID = "c9bf9e57-1685-4c89-bafb-ff5af830be8a";

const VALID_PAYLOAD = {
  workspaceId: WORKSPACE_ID,
  invitationId: INVITATION_ID,
};

type RouteOptions = Omit<
  Parameters<typeof registerGcpPubSubPushRoute>[0],
  "app" | "path"
>;

let app: FastifyInstance | null = null;

afterEach(async () => {
  await app?.close();
  app = null;
});

const start = async (options: RouteOptions): Promise<FastifyInstance> => {
  const instance = Fastify();
  registerGcpPubSubPushRoute({ app: instance, path: "/push", ...options });
  await instance.ready();
  app = instance;
  return instance;
};

const encodedFor = (topicName: string, payload: unknown): string =>
  Buffer.from(
    encodeEnvelope(createEnvelope({ topicName, schemaVersion: 1, payload })),
  ).toString("base64");

const post = (instance: FastifyInstance, body: unknown) =>
  instance.inject({
    method: "POST",
    url: "/push",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify(body),
  });

const handlerFn = () =>
  vi.fn(async (_message: ReceivedMessage<"workspaceMemberInvited">) => {});

describe("registerGcpPubSubPushRoute", () => {
  it("dispatches a valid push to the matching handler and returns 204", async () => {
    const handler = handlerFn();
    const instance = await start({
      handlers: { workspaceMemberInvited: handler },
    });

    const response = await post(instance, {
      message: {
        data: encodedFor("workspace.member.invited.v1", VALID_PAYLOAD),
        messageId: "pm-1",
        deliveryAttempt: 2,
      },
      subscription: "projects/p/subscriptions/s",
    });

    expect(response.statusCode).toBe(204);
    expect(handler).toHaveBeenCalledTimes(1);
    const received = handler.mock.calls[0]![0];
    expect(received.payload).toEqual(VALID_PAYLOAD);
    expect(received.metadata.providerMessageId).toBe("pm-1");
    expect(received.metadata.deliveryAttempt).toBe(2);
  });

  it("prefers the top-level deliveryAttempt over the nested one", async () => {
    const handler = handlerFn();
    const instance = await start({
      handlers: { workspaceMemberInvited: handler },
    });

    await post(instance, {
      message: {
        data: encodedFor("workspace.member.invited.v1", VALID_PAYLOAD),
        messageId: "pm-1",
        deliveryAttempt: 2,
      },
      deliveryAttempt: 5,
      subscription: "s",
    });

    expect(handler.mock.calls[0]![0].metadata.deliveryAttempt).toBe(5);
  });

  it("returns 204 and reports invalid data without calling the handler", async () => {
    const handler = handlerFn();
    const onInvalidMessage = vi.fn();
    const instance = await start({
      handlers: { workspaceMemberInvited: handler },
      onInvalidMessage,
    });

    // "bm90anNvbg==" decodes to "notjson", which fails envelope decoding.
    const response = await post(instance, {
      message: { data: "bm90anNvbg==", messageId: "pm-1" },
      subscription: "s",
    });

    expect(response.statusCode).toBe(204);
    expect(handler).not.toHaveBeenCalled();
    expect(onInvalidMessage).toHaveBeenCalledTimes(1);
  });

  it("returns 204 for a malformed push body", async () => {
    const handler = handlerFn();
    const onInvalidMessage = vi.fn();
    const instance = await start({
      handlers: { workspaceMemberInvited: handler },
      onInvalidMessage,
    });

    const response = await post(instance, { not: "a push body" });

    expect(response.statusCode).toBe(204);
    expect(handler).not.toHaveBeenCalled();
    expect(onInvalidMessage).toHaveBeenCalledTimes(1);
  });

  it("returns 204 and reports an unknown topic without calling the handler", async () => {
    const handler = handlerFn();
    const onUnhandledTopic = vi.fn();
    const instance = await start({
      handlers: { workspaceMemberInvited: handler },
      onUnhandledTopic,
    });

    const response = await post(instance, {
      message: {
        data: encodedFor("totally.unknown.topic.v1", VALID_PAYLOAD),
        messageId: "pm-1",
      },
      subscription: "s",
    });

    expect(response.statusCode).toBe(204);
    expect(handler).not.toHaveBeenCalled();
    expect(onUnhandledTopic).toHaveBeenCalledWith({
      topic: "totally.unknown.topic.v1",
    });
  });

  it("returns 204 and reports an invalid payload without calling the handler", async () => {
    const handler = handlerFn();
    const onInvalidMessage = vi.fn();
    const instance = await start({
      handlers: { workspaceMemberInvited: handler },
      onInvalidMessage,
    });

    const response = await post(instance, {
      message: {
        data: encodedFor("workspace.member.invited.v1", { workspaceId: "x" }),
        messageId: "pm-1",
      },
      subscription: "s",
    });

    expect(response.statusCode).toBe(204);
    expect(handler).not.toHaveBeenCalled();
    expect(onInvalidMessage).toHaveBeenCalledTimes(1);
  });

  it("returns 204 and reports when no handler is registered for a known topic", async () => {
    const onUnhandledTopic = vi.fn();
    const instance = await start({
      handlers: {} as PubSubHandlers,
      onUnhandledTopic,
    });

    const response = await post(instance, {
      message: {
        data: encodedFor("workspace.member.invited.v1", VALID_PAYLOAD),
        messageId: "pm-1",
      },
      subscription: "s",
    });

    expect(response.statusCode).toBe(204);
    expect(onUnhandledTopic).toHaveBeenCalledWith({
      topic: "workspaceMemberInvited",
    });
  });

  it("propagates a handler error as a non-2xx response so GCP redelivers", async () => {
    const handlers: PubSubHandlers = {
      workspaceMemberInvited: async () => {
        throw new Error("handler boom");
      },
    };
    const instance = await start({ handlers });

    const response = await post(instance, {
      message: {
        data: encodedFor("workspace.member.invited.v1", VALID_PAYLOAD),
        messageId: "pm-1",
      },
      subscription: "s",
    });

    expect(response.statusCode).toBeGreaterThanOrEqual(500);
  });
});
