import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const gauges = new Map<
    string,
    (observer: { observe: ReturnType<typeof vi.fn> }) => void
  >();
  return {
    gauges,
    observableGauge: vi.fn(
      (
        name: string,
        callback: (observer: { observe: ReturnType<typeof vi.fn> }) => void,
      ) => {
        gauges.set(name, callback);
        return {};
      },
    ),
  };
});

vi.mock("@runsheet/observability", () => ({
  OBSERVABILITY_ATTRIBUTES: {
    correlationId: "correlation.id",
    jobId: "job.id",
    outboxType: "outbox.type",
    stream: "stream",
    topic: "topic",
    workspaceId: "workspace.id",
  },
  counter: () => ({ add: vi.fn() }),
  histogram: () => ({ record: vi.fn() }),
  logger: { warn: vi.fn() },
  observableGauge: mocks.observableGauge,
  standardAttributes: (attributes: Record<string, unknown>) => attributes,
  withJobSpan: <T>(
    _name: string,
    _attributes: Record<string, unknown>,
    fn: () => T,
  ) => fn(),
}));

import { startWorkerMetrics } from "./worker-metrics";

describe("startWorkerMetrics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("polls outbox and stream snapshots for low-cardinality gauges", async () => {
    const quit = vi.fn();
    const xpending = vi
      .fn()
      .mockResolvedValue([2, "1767225600000-0", "1767225601000-0", []]);
    const createConnection = vi.fn(() => ({
      quit,
      xlen: vi.fn().mockResolvedValue(9),
      xpending,
    }));
    const repos = {
      emailOutbox: {
        health: vi.fn().mockResolvedValue({
          queuedCount: 3,
          processingCount: 1,
          failedRecentCount: 0,
          oldestQueuedAgeMs: 5000,
        }),
      },
      billingActionOutbox: {
        health: vi.fn().mockResolvedValue({
          pendingCount: 2,
          processingCount: 1,
          failedRecentCount: 0,
          exhaustedCount: 0,
          oldestPendingAgeMs: 7000,
        }),
      },
    };

    const handle = startWorkerMetrics({
      createConnection: createConnection as never,
      now: () => 1767225605000,
      pollIntervalMs: 60_000,
      repos: repos as never,
      streamKeys: ["runsheet:stream:email"],
      valkeyUrl: "redis://localhost:6379",
    });
    await vi.waitFor(() => {
      expect(xpending).toHaveBeenCalled();
    });

    const observe = vi.fn();
    mocks.gauges.get("runsheet.worker.outbox.backlog")?.({ observe });
    mocks.gauges.get("runsheet.worker.outbox.oldest_queued_age")?.({
      observe,
    });
    mocks.gauges.get("runsheet.valkey.stream.length")?.({ observe });
    mocks.gauges.get("runsheet.valkey.stream.pending")?.({ observe });
    mocks.gauges.get("runsheet.valkey.stream.oldest_pending_age")?.({
      observe,
    });

    expect(observe).toHaveBeenCalledWith(4, { "outbox.type": "email" });
    expect(observe).toHaveBeenCalledWith(3, { "outbox.type": "billing" });
    expect(observe).toHaveBeenCalledWith(5000, { "outbox.type": "email" });
    expect(observe).toHaveBeenCalledWith(7000, { "outbox.type": "billing" });
    expect(observe).toHaveBeenCalledWith(9, {
      stream: "runsheet:stream:email",
    });
    expect(observe).toHaveBeenCalledWith(2, {
      stream: "runsheet:stream:email",
    });
    expect(observe).toHaveBeenCalledWith(5000, {
      stream: "runsheet:stream:email",
    });

    await handle.stop();
    expect(quit).toHaveBeenCalled();
  });
});
