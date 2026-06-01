import { describe, expect, it, vi } from "vitest";
import type { EmailWorkerConfig } from "./config";
import { processEmailOutboxRowById } from "./process-one-by-id";

const config: EmailWorkerConfig = {
  outboxBodyEncryptionKey: "ZGV2LW9ubHktaW5zZWN1cmUtb3V0Ym94LWtleS0zMmI",
  workerPollIntervalMs: 5_000,
  workerConcurrency: 5,
  workerLeaseSeconds: 120,
  backoffBaseMs: 30_000,
  backoffMaxMs: 3_600_000,
  failedBodyRetentionMs: 604_800_000,
  cancelledBodyRetentionMs: 3_600_000,
  staleQueuedDays: 7,
};

const queuedRow = () => ({
  id: "outbox-1",
  attempts: 0,
  maxAttempts: 5,
  subject: "Subject",
  html: "<p>Body</p>",
  text: "Body",
  fromAddress: "from@example.com",
  recipientEmail: "to@example.com",
  replyTo: null,
  templateKey: "system.test.v1",
  templateVersion: 1,
  recipientHash: "recipient-hash",
});

const logger = { info: vi.fn(), warn: vi.fn(), debug: vi.fn(), error: vi.fn() };

const makeDeps = (claimResult: unknown, existingRow: unknown = null) => {
  const markSent = vi.fn().mockResolvedValue(true);
  const claimById = vi.fn().mockResolvedValue(claimResult);
  const findById = vi.fn().mockResolvedValue(existingRow);
  const send = vi
    .fn()
    .mockResolvedValue({ ok: true, messageId: "provider-msg-1" });
  return {
    deps: {
      db: {
        transaction: vi.fn(async (fn: (arg: unknown) => unknown) =>
          fn({ repos: { emailOutbox: { claimById } } }),
        ),
      },
      repos: { emailOutbox: { findById, markSent } },
      provider: { kind: "capture", send },
      config,
      logger,
    },
    send,
    markSent,
    claimById,
    findById,
  };
};

describe("processEmailOutboxRowById", () => {
  it("claims the row by id, sends it, and settles it as sent", async () => {
    const { deps, send, markSent, claimById } = makeDeps(queuedRow());
    const now = new Date("2026-05-20T10:02:00.000Z");

    const result = await processEmailOutboxRowById({
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      db: deps.db as any,
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      repos: deps.repos as any,
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      provider: deps.provider as any,
      config,
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      logger: deps.logger as any,
      outboxId: "outbox-1",
      workerId: "worker-1",
      now,
    });

    expect(claimById).toHaveBeenCalledWith("worker-1", "outbox-1", now, {
      staleProcessingCutoff: new Date("2026-05-20T10:00:00.000Z"),
    });
    expect(send).toHaveBeenCalledOnce();
    expect(markSent).toHaveBeenCalled();
    expect(result.outcome).toBe("sent");
  });

  it("no-ops when the row is already sent, missing, or not due", async () => {
    const { deps, send } = makeDeps(null);

    const result = await processEmailOutboxRowById({
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      db: deps.db as any,
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      repos: deps.repos as any,
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      provider: deps.provider as any,
      config,
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      logger: deps.logger as any,
      outboxId: "outbox-1",
      workerId: "worker-1",
    });

    expect(send).not.toHaveBeenCalled();
    expect(result.outcome).toBe("skipped");
  });

  it("propagates a fresh processing lock so Pub/Sub keeps redelivering", async () => {
    const { deps, send } = makeDeps(null, {
      id: "outbox-1",
      status: "processing",
      lockedAt: new Date("2026-05-20T10:01:00.000Z"),
    });

    await expect(
      processEmailOutboxRowById({
        // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
        db: deps.db as any,
        // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
        repos: deps.repos as any,
        // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
        provider: deps.provider as any,
        config,
        // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
        logger: deps.logger as any,
        outboxId: "outbox-1",
        workerId: "worker-1",
        now: new Date("2026-05-20T10:02:00.000Z"),
      }),
    ).rejects.toThrow("Email outbox row is still locked");

    expect(send).not.toHaveBeenCalled();
  });
});
