import { describe, expect, it } from "vitest";
import { createEnvelope, decodeEnvelope, encodeEnvelope } from "./envelope";
import { PubSubDecodeError } from "./errors";
import type { Envelope } from "./types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const WORKSPACE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const INVITATION_ID = "c9bf9e57-1685-4c89-bafb-ff5af830be8a";
const ACTOR_ID = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
const CORRELATION_ID = "1ee9aa1b-6510-4105-92b9-7171bb2f3089";
const CAUSATION_ID = "b7f8e1a2-3c4d-4e5f-8a9b-0c1d2e3f4a5b";
const IDEMPOTENCY_KEY = "8f14e45f-ceea-467a-9ba3-6b3f1c2d4e5a";

const PAYLOAD = { workspaceId: WORKSPACE_ID, invitationId: INVITATION_ID };

describe("createEnvelope", () => {
  it("generates a UUID id when no idempotencyKey is provided", () => {
    const env = createEnvelope({
      topicName: "workspace.member.invited.v1",
      schemaVersion: 1,
      payload: PAYLOAD,
    });

    expect(env.id).toMatch(UUID_RE);
  });

  it("uses idempotencyKey as the id when provided", () => {
    const env = createEnvelope({
      topicName: "workspace.member.invited.v1",
      schemaVersion: 1,
      payload: PAYLOAD,
      options: { idempotencyKey: IDEMPOTENCY_KEY },
    });

    expect(env.id).toBe(IDEMPOTENCY_KEY);
  });

  it("sets schemaVersion from the argument and a parseable publishedAt", () => {
    const env = createEnvelope({
      topicName: "workspace.member.invited.v1",
      schemaVersion: 4,
      payload: PAYLOAD,
    });

    expect(env.metadata.schemaVersion).toBe(4);
    const parsed = Date.parse(env.metadata.publishedAt);
    expect(Number.isNaN(parsed)).toBe(false);
    expect(env.metadata.publishedAt).toBe(new Date(parsed).toISOString());
  });

  it("omits absent optional metadata keys rather than setting undefined", () => {
    const env = createEnvelope({
      topicName: "workspace.member.invited.v1",
      schemaVersion: 1,
      payload: PAYLOAD,
    });

    expect("correlationId" in env.metadata).toBe(false);
    expect("causationId" in env.metadata).toBe(false);
    expect("workspaceId" in env.metadata).toBe(false);
    expect("actorId" in env.metadata).toBe(false);
  });

  it("includes optional metadata when provided", () => {
    const env = createEnvelope({
      topicName: "workspace.member.invited.v1",
      schemaVersion: 1,
      payload: PAYLOAD,
      options: {
        correlationId: CORRELATION_ID,
        causationId: CAUSATION_ID,
        workspaceId: WORKSPACE_ID,
        actorId: ACTOR_ID,
      },
    });

    expect(env.metadata.correlationId).toBe(CORRELATION_ID);
    expect(env.metadata.causationId).toBe(CAUSATION_ID);
    expect(env.metadata.workspaceId).toBe(WORKSPACE_ID);
    expect(env.metadata.actorId).toBe(ACTOR_ID);
  });
});

describe("encodeEnvelope / decodeEnvelope", () => {
  it("round-trips a fully-populated envelope", () => {
    const env = createEnvelope({
      topicName: "workspace.member.invited.v1",
      schemaVersion: 2,
      payload: PAYLOAD,
      options: {
        correlationId: CORRELATION_ID,
        causationId: CAUSATION_ID,
        workspaceId: WORKSPACE_ID,
        actorId: ACTOR_ID,
        idempotencyKey: IDEMPOTENCY_KEY,
      },
    });

    const decoded = decodeEnvelope(encodeEnvelope(env));
    expect(decoded).toEqual(env);
  });

  it("throws PubSubDecodeError on invalid JSON", () => {
    expect(() => decodeEnvelope("not json")).toThrow(PubSubDecodeError);
  });

  it("throws PubSubDecodeError on a structurally-invalid envelope", () => {
    expect(() => decodeEnvelope("{}")).toThrow(PubSubDecodeError);
    expect(() =>
      decodeEnvelope(JSON.stringify({ id: "x", topic: "t", payload: {} })),
    ).toThrow(PubSubDecodeError);
  });

  it("does not validate the payload against any topic schema", () => {
    const env = createEnvelope({
      topicName: "workspace.member.invited.v1",
      schemaVersion: 1,
      payload: { totally: "wrong", shape: 123 },
    });

    const decoded = decodeEnvelope(encodeEnvelope(env));
    expect(decoded.payload).toEqual({ totally: "wrong", shape: 123 });
  });

  it("decodes from a Buffer", () => {
    const env = createEnvelope({
      topicName: "workspace.member.invited.v1",
      schemaVersion: 1,
      payload: PAYLOAD,
    });

    const decoded = decodeEnvelope(Buffer.from(encodeEnvelope(env), "utf8"));
    expect(decoded).toEqual<Envelope>(env);
  });
});
