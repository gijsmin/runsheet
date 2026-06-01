import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EmailWorkerConfig } from "./config";
import { type TickResult, tickOnce } from "./tick";
import { createEmailWorker } from "./worker";

vi.mock("./tick", () => ({
  tickOnce: vi.fn(),
}));

describe("createEmailWorker", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("skips interval ticks while a prior tick is in flight", async () => {
    const tickResolvers: Array<() => void> = [];
    vi.mocked(tickOnce).mockImplementation(
      () =>
        new Promise<TickResult>((resolve) => {
          tickResolvers.push(() => resolve(makeTickResult()));
        }),
    );
    const logger = {
      info: vi.fn(),
      debug: vi.fn(),
      error: vi.fn(),
    };
    const worker = createEmailWorker({
      db: {} as never,
      repos: {} as never,
      provider: {} as never,
      config: makeConfig(),
      logger: logger as never,
      workerId: "worker-1",
    });

    worker.start();
    await Promise.resolve();
    expect(tickOnce).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(5_000);
    expect(tickOnce).toHaveBeenCalledTimes(1);
    expect(logger.debug).toHaveBeenCalledWith(
      expect.objectContaining({
        msg: "email_worker_tick_skipped",
        reason: "tick_in_flight",
      }),
    );

    tickResolvers.shift()?.();
    await Promise.resolve();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(tickOnce).toHaveBeenCalledTimes(2);

    tickResolvers.shift()?.();
    await worker.stop();
  });
});

const makeConfig = (): EmailWorkerConfig => ({
  outboxBodyEncryptionKey: "ZGV2LW9ubHktaW5zZWN1cmUtb3V0Ym94LWtleS0zMmI",
  workerPollIntervalMs: 5_000,
  workerConcurrency: 5,
  workerLeaseSeconds: 120,
  backoffBaseMs: 30_000,
  backoffMaxMs: 3_600_000,
  failedBodyRetentionMs: 604_800_000,
  cancelledBodyRetentionMs: 3_600_000,
  staleQueuedDays: 7,
});

const makeTickResult = (): TickResult => ({
  workerId: "worker-1",
  claimed: 0,
  sent: 0,
  retried: 0,
  failed: 0,
  reclaimed: 0,
  durationMs: 0,
});
