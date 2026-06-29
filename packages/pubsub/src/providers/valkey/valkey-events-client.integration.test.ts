import type { Redis } from "ioredis";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PubSubChannel } from "../../constants";
import { interpretEnvelope } from "../../consumer";
import { streamNameForChannel } from "../../streams/stream-names";
import { createValkeyConnection } from "./valkey-connection";
import { ValkeyEventsClient } from "./valkey-events-client";
import { ensureConsumerGroup, readGroup, xack } from "./valkey-streams";

// Gated on a real Valkey/Redis instance. CI provides one via a service container;
// locally it is skipped unless TEST_VALKEY_URL is set.
const url = process.env.TEST_VALKEY_URL;
const emailStream = streamNameForChannel(PubSubChannel.Email);
const GROUP = "test-group";
const CONSUMER = "test-consumer";

const EMAIL_PAYLOAD = {
  outboxId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  workspaceId: "c9bf9e57-1685-4c89-bafb-ff5af830be8a",
};

describe.skipIf(!url)("ValkeyEventsClient (integration)", () => {
  let client: ValkeyEventsClient;
  let admin: Redis;

  beforeAll(async () => {
    client = new ValkeyEventsClient({ url: url as string, streamMaxLen: 1000 });
    admin = createValkeyConnection(url as string);
    await admin.del(emailStream);
    await ensureConsumerGroup(admin, emailStream, GROUP);
  });

  afterAll(async () => {
    await admin.del(emailStream);
    await admin.quit();
    await client.close();
  });

  it("round-trips a durable trigger: publish → XREADGROUP → XACK", async () => {
    const { messageId } = await client.publish(
      "emailSendRequested",
      EMAIL_PAYLOAD,
    );
    expect(messageId).toBeTruthy();

    const entries = await readGroup(admin, emailStream, GROUP, CONSUMER, {
      count: 10,
      blockMs: 1000,
    });
    expect(entries).toHaveLength(1);

    const entry = entries[0];
    if (!entry) throw new Error("expected a stream entry");

    const result = interpretEnvelope(entry.envelope);
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.message.topic).toBe("emailSendRequested");
      expect(result.message.payload).toEqual(EMAIL_PAYLOAD);
      expect(result.message.id).toBe(messageId);
    }

    // Acked entries leave the pending list and are never redelivered.
    await xack(admin, emailStream, GROUP, entry.id);
    const after = await readGroup(admin, emailStream, GROUP, CONSUMER, {
      count: 10,
      blockMs: 200,
    });
    expect(after).toHaveLength(0);
  });

  it("creates the consumer group idempotently (BUSYGROUP is ignored)", async () => {
    await expect(
      ensureConsumerGroup(admin, emailStream, GROUP),
    ).resolves.toBeUndefined();
  });
});
