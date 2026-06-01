import { beforeEach, describe, expect, it, vi } from "vitest";
import { processBillingOutboxRowById } from "./process-one-by-id";
import { processOutboxRow } from "./process-row";

vi.mock("./process-row", () => ({ processOutboxRow: vi.fn() }));

const logger = { info: vi.fn(), warn: vi.fn(), debug: vi.fn(), error: vi.fn() };

const makeCtx = (claimResult: unknown, existingRow: unknown = null) => {
  const claimById = vi.fn().mockResolvedValue(claimResult);
  const findById = vi.fn().mockResolvedValue(existingRow);
  const ctx = {
    billingStripe: {},
    db: {
      transaction: vi.fn(async (fn: (arg: unknown) => unknown) =>
        fn({ repos: { billingActionOutbox: { claimById } } }),
      ),
    },
    repos: { billingActionOutbox: { findById } },
  };
  return { ctx, claimById, findById };
};

describe("processBillingOutboxRowById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("claims the row by id and delegates to processOutboxRow", async () => {
    const now = new Date("2026-05-20T10:12:00.000Z");
    const row = {
      id: "outbox-1",
      workspaceId: "ws-1",
      actionType: "sync_billing_summary",
      lockedBy: "worker-1",
    };
    vi.mocked(processOutboxRow).mockResolvedValue("processed");
    const { ctx, claimById } = makeCtx(row);

    const outcome = await processBillingOutboxRowById(
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      ctx as any,
      {
        outboxId: "outbox-1",
        workerId: "worker-1",
        now,
        // biome-ignore lint/suspicious/noExplicitAny: faked logger for a focused orchestration test
        logger: logger as any,
      },
    );

    expect(claimById).toHaveBeenCalledWith("worker-1", "outbox-1", now, {
      staleProcessingCutoff: new Date("2026-05-20T10:02:00.000Z"),
    });
    expect(processOutboxRow).toHaveBeenCalledOnce();
    expect(outcome).toBe("processed");
  });

  it("uses the configured lease window when reclaiming stale trigger locks", async () => {
    const now = new Date("2026-05-20T10:12:00.000Z");
    const row = {
      id: "outbox-1",
      workspaceId: "ws-1",
      actionType: "sync_billing_summary",
      lockedBy: "worker-1",
    };
    vi.mocked(processOutboxRow).mockResolvedValue("processed");
    const { ctx, claimById } = makeCtx(row);

    await processBillingOutboxRowById(
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      ctx as any,
      {
        outboxId: "outbox-1",
        workerId: "worker-1",
        leaseSeconds: 30,
        now,
        // biome-ignore lint/suspicious/noExplicitAny: faked logger for a focused orchestration test
        logger: logger as any,
      },
    );

    expect(claimById).toHaveBeenCalledWith("worker-1", "outbox-1", now, {
      staleProcessingCutoff: new Date("2026-05-20T10:11:30.000Z"),
    });
  });

  it("no-ops when the row is already processed, missing, or not due", async () => {
    const { ctx } = makeCtx(null);

    const outcome = await processBillingOutboxRowById(
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      ctx as any,
      {
        outboxId: "outbox-1",
        workerId: "worker-1",
        // biome-ignore lint/suspicious/noExplicitAny: faked logger for a focused orchestration test
        logger: logger as any,
      },
    );

    expect(processOutboxRow).not.toHaveBeenCalled();
    expect(outcome).toBe("skipped");
  });

  it("propagates a fresh processing lock so Pub/Sub keeps redelivering", async () => {
    const { ctx } = makeCtx(null, {
      id: "outbox-1",
      status: "processing",
      lockedAt: new Date("2026-05-20T10:01:00.000Z"),
    });

    await expect(
      processBillingOutboxRowById(
        // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
        ctx as any,
        {
          outboxId: "outbox-1",
          workerId: "worker-1",
          now: new Date("2026-05-20T10:02:00.000Z"),
          // biome-ignore lint/suspicious/noExplicitAny: faked logger for a focused orchestration test
          logger: logger as any,
        },
      ),
    ).rejects.toThrow("Billing action outbox row is still locked");

    expect(processOutboxRow).not.toHaveBeenCalled();
  });
});
