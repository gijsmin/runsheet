import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReceivedMessage } from "../../types";

const mocks = vi.hoisted(() => {
  const counters = new Map<string, { add: ReturnType<typeof vi.fn> }>();
  const histograms = new Map<string, { record: ReturnType<typeof vi.fn> }>();
  return {
    counters,
    histograms,
    withJobSpan: vi.fn(
      <T>(_name: string, _attributes: Record<string, unknown>, fn: () => T) =>
        fn(),
    ),
    counter: vi.fn((name: string) => {
      const instrument = { add: vi.fn() };
      counters.set(name, instrument);
      return instrument;
    }),
    histogram: vi.fn((name: string) => {
      const instrument = { record: vi.fn() };
      histograms.set(name, instrument);
      return instrument;
    }),
  };
});

vi.mock("@runsheet/observability", () => ({
  OBSERVABILITY_ATTRIBUTES: {
    workspaceId: "workspace.id",
    eventId: "event.id",
    jobId: "job.id",
    topic: "topic",
    stream: "stream",
    outboxType: "outbox.type",
    correlationId: "correlation.id",
  },
  counter: mocks.counter,
  histogram: mocks.histogram,
  standardAttributes: (attributes: Record<string, unknown>) => attributes,
  withJobSpan: mocks.withJobSpan,
}));

import {
  observeStreamDrop,
  observeStreamMessage,
  recordPublishFailure,
  recordSubscriberReconnect,
} from "./valkey-observability";

const message = {
  id: "message-1",
  topic: "emailSendRequested",
  payload: {
    outboxId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    workspaceId: "c9bf9e57-1685-4c89-bafb-ff5af830be8a",
  },
  metadata: {
    publishedAt: "2026-07-02T00:00:00.000Z",
    schemaVersion: 1,
    workspaceId: "c9bf9e57-1685-4c89-bafb-ff5af830be8a",
    correlationId: "corr-1",
  },
} satisfies ReceivedMessage<"emailSendRequested">;

describe("valkey observability", () => {
  beforeEach(() => {
    mocks.withJobSpan.mockClear();
    for (const instrument of mocks.counters.values()) {
      instrument.add.mockClear();
    }
    for (const instrument of mocks.histograms.values()) {
      instrument.record.mockClear();
    }
  });

  it("wraps stream handler work in a safe job span and records success metrics", async () => {
    await expect(
      observeStreamMessage(
        { streamKey: "runsheet:stream:email", message },
        async () => "handled",
      ),
    ).resolves.toBe("handled");

    expect(mocks.withJobSpan).toHaveBeenCalledWith(
      "worker.stream.message",
      expect.objectContaining({
        "correlation.id": "corr-1",
        "job.id": "message-1",
        "outbox.type": "email",
        stream: "runsheet:stream:email",
        topic: "emailSendRequested",
        "workspace.id": "c9bf9e57-1685-4c89-bafb-ff5af830be8a",
      }),
      expect.any(Function),
    );
    expect(
      mocks.counters.get("runsheet.worker.jobs.processed")?.add,
    ).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        "outbox.type": "email",
        stream: "runsheet:stream:email",
        topic: "emailSendRequested",
      }),
    );
    expect(
      mocks.histograms.get("runsheet.worker.job.duration")?.record,
    ).toHaveBeenCalledWith(
      expect.any(Number),
      expect.objectContaining({
        "outbox.type": "email",
        stream: "runsheet:stream:email",
        topic: "emailSendRequested",
      }),
    );
  });

  it("records stream handler failures and rethrows", async () => {
    await expect(
      observeStreamMessage(
        { streamKey: "runsheet:stream:email", message },
        async () => {
          throw new Error("boom");
        },
      ),
    ).rejects.toThrow("boom");

    expect(
      mocks.counters.get("runsheet.worker.jobs.failed")?.add,
    ).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        "outbox.type": "email",
        stream: "runsheet:stream:email",
        topic: "emailSendRequested",
      }),
    );
  });

  it("records dropped stream messages and Valkey pubsub failures", () => {
    observeStreamDrop({
      streamKey: "runsheet:stream:email",
      topic: "email.send.requested.v1",
      reason: "invalid_payload",
    });
    recordPublishFailure({
      topic: "emailSendRequested",
      streamKey: "runsheet:stream:email",
    });
    recordSubscriberReconnect();

    expect(
      mocks.counters.get("runsheet.worker.jobs.dropped")?.add,
    ).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ reason: "invalid_payload" }),
    );
    expect(
      mocks.counters.get("runsheet.valkey.pubsub.publish_failures")?.add,
    ).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ topic: "emailSendRequested" }),
    );
    expect(
      mocks.counters.get("runsheet.valkey.pubsub.subscriber_reconnects")?.add,
    ).toHaveBeenCalledWith(1);
  });
});
