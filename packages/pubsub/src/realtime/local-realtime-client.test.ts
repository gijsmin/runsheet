import { describe, expect, it } from "vitest";
import { buildRealtimeEvent } from "./events";
import { LocalRealtimeClient } from "./local-realtime-client";

const event = buildRealtimeEvent({
  type: "attendee.updated",
  workspaceId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  eventId: "c9bf9e57-1685-4c89-bafb-ff5af830be8a",
  attendeeId: "9b2e5f7a-0c1d-4e3a-8b6c-1a2b3c4d5e6f",
});
const CHANNEL = "runsheet:rt:workspace:f47ac10b-58cc-4372-a567-0e02b2c3d479";

describe("LocalRealtimeClient", () => {
  it("delivers a published event to a subscriber on the same channel", async () => {
    const client = new LocalRealtimeClient();
    const received: unknown[] = [];
    await client.subscribeRealtime(CHANNEL, (e) => {
      received.push(e);
    });

    await client.publishRealtime(CHANNEL, event);

    expect(received).toEqual([event]);
    await client.close();
  });

  it("stops delivery after unsubscribe", async () => {
    const client = new LocalRealtimeClient();
    const received: unknown[] = [];
    const subscription = await client.subscribeRealtime(CHANNEL, (e) => {
      received.push(e);
    });

    await subscription.unsubscribe();
    await client.publishRealtime(CHANNEL, event);

    expect(received).toEqual([]);
    await client.close();
  });

  it("does not deliver across different channels", async () => {
    const client = new LocalRealtimeClient();
    const received: unknown[] = [];
    await client.subscribeRealtime("runsheet:rt:workspace:other", (e) => {
      received.push(e);
    });

    await client.publishRealtime(CHANNEL, event);

    expect(received).toEqual([]);
    await client.close();
  });
});
