import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { workspaceRealtimeChannel } from "../../channels/channel-names";
import { buildRealtimeEvent } from "../../realtime/events";
import { ValkeyRealtimeClient } from "./valkey-realtime-client";

// Gated on a real Valkey/Redis instance (CI service container; skipped locally
// unless TEST_VALKEY_URL is set).
const url = process.env.TEST_VALKEY_URL;
const workspaceId = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const channel = workspaceRealtimeChannel(workspaceId);

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

describe.skipIf(!url)("ValkeyRealtimeClient (integration)", () => {
  let client: ValkeyRealtimeClient;

  beforeAll(() => {
    client = new ValkeyRealtimeClient(url as string);
  });

  afterAll(async () => {
    await client.close();
  });

  it("delivers a published event to a subscriber on the same channel", async () => {
    const received: unknown[] = [];
    const subscription = await client.subscribeRealtime(channel, (event) => {
      received.push(event);
    });
    await wait(100); // let SUBSCRIBE take effect

    const event = buildRealtimeEvent({
      type: "attendee.updated",
      workspaceId,
      eventId: "c9bf9e57-1685-4c89-bafb-ff5af830be8a",
      attendeeId: "9b2e5f7a-0c1d-4e3a-8b6c-1a2b3c4d5e6f",
    });
    await client.publishRealtime(channel, event);
    await wait(100);

    expect(received).toEqual([event]);
    await subscription.unsubscribe();
  });
});
