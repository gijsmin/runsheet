import { logger } from "@runsheet/observability";
import { createEnvelope, encodeEnvelope } from "@runsheet/pubsub";
import Fastify, { type FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPubSubHandlers } from "../handlers";
import { registerPubSubRoutes } from "./register-pubsub-routes";

const PUSH_PATH = "/internal/pubsub/gcp";
const WORKSPACE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const INVITATION_ID = "c9bf9e57-1685-4c89-bafb-ff5af830be8a";
// Pin the envelope id so the handled-log assertion is deterministic. The handler
// logs `message.id` (the envelope id), not the GCP provider messageId.
const ENVELOPE_ID = "8f14e45f-ceea-467a-9ba3-6b3f1c2d4e5a";

const spyOnInfo = () =>
  vi.spyOn(logger, "info").mockImplementation(() => logger);

/** Wraps an encoded envelope in a base64 GCP push body, as the real adapter expects. */
const pushBody = (data: string, messageId: string) => ({
  message: { data, messageId },
  subscription: "s",
});

const encodeValidPush = (): string => {
  const env = createEnvelope({
    topicName: "workspace.member.invited.v1",
    schemaVersion: 1,
    payload: { workspaceId: WORKSPACE_ID, invitationId: INVITATION_ID },
    options: { idempotencyKey: ENVELOPE_ID },
  });
  return Buffer.from(encodeEnvelope(env)).toString("base64");
};

/** True when logger.info received a `pubsub.handled` event during the test. */
const sawHandledEvent = (spy: ReturnType<typeof spyOnInfo>): boolean =>
  spy.mock.calls.some(
    ([arg]) =>
      typeof arg === "object" &&
      arg !== null &&
      (arg as { event?: unknown }).event === "pubsub.handled",
  );

describe("registerPubSubRoutes", () => {
  let app: FastifyInstance;
  let infoSpy: ReturnType<typeof spyOnInfo>;

  beforeEach(async () => {
    infoSpy = spyOnInfo();
    app = Fastify();
    // Only the log-only workspace.member.invited.v1 path is exercised here, so
    // the stateful handlers' deps can be faked.
    registerPubSubRoutes(
      app,
      createPubSubHandlers({
        db: {} as never,
        repos: {} as never,
        emailProvider: {} as never,
        emailWorkerConfig: {} as never,
        billingStripe: {} as never,
        billingLeaseSeconds: 600,
        billingMaxAttempts: 6,
      }),
    );
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
    vi.restoreAllMocks();
  });

  it("returns 204 and runs the handler for a valid push message", async () => {
    const response = await app.inject({
      method: "POST",
      url: PUSH_PATH,
      headers: { "content-type": "application/json" },
      payload: JSON.stringify(pushBody(encodeValidPush(), "pm-1")),
    });

    expect(response.statusCode).toBe(204);
    expect(sawHandledEvent(infoSpy)).toBe(true);

    const handled = infoSpy.mock.calls.find(
      ([arg]) =>
        typeof arg === "object" &&
        arg !== null &&
        (arg as { event?: unknown }).event === "pubsub.handled",
    );
    expect(handled?.[0]).toMatchObject({
      event: "pubsub.handled",
      topic: "workspace.member.invited.v1",
      messageId: ENVELOPE_ID,
      workspaceId: WORKSPACE_ID,
      invitationId: INVITATION_ID,
    });
  });

  it("returns 204 without handling a message whose data is not valid JSON", async () => {
    // "bm90anNvbg==" decodes to "notjson", which fails envelope decoding.
    const response = await app.inject({
      method: "POST",
      url: PUSH_PATH,
      headers: { "content-type": "application/json" },
      payload: JSON.stringify(pushBody("bm90anNvbg==", "pm-2")),
    });

    expect(response.statusCode).toBe(204);
    expect(sawHandledEvent(infoSpy)).toBe(false);
  });

  it("returns 204 without handling an unknown-topic envelope", async () => {
    const env = createEnvelope({
      topicName: "totally.unknown.topic.v1",
      schemaVersion: 1,
      payload: { workspaceId: WORKSPACE_ID, invitationId: INVITATION_ID },
    });
    const data = Buffer.from(encodeEnvelope(env)).toString("base64");

    const response = await app.inject({
      method: "POST",
      url: PUSH_PATH,
      headers: { "content-type": "application/json" },
      payload: JSON.stringify(pushBody(data, "pm-3")),
    });

    expect(response.statusCode).toBe(204);
    expect(sawHandledEvent(infoSpy)).toBe(false);
  });
});
