import { describe, expect, it, vi } from "vitest";
import type { EmailWorkerConfig } from "./config";
import { sendClaimedEmailRow, tickOnce } from "./tick";

const config: EmailWorkerConfig = {
  outboxBodyEncryptionKey: "ZGV2LW9ubHktaW5zZWN1cmUtb3V0Ym94LWtleS0zMmI",
  workerPollIntervalMs: 60_000,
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

const makeDeps = (claimResult: unknown[]) => {
  const reclaimStaleLocks = vi.fn().mockResolvedValue(0);
  const claimDue = vi.fn().mockResolvedValue(claimResult);
  const markSent = vi.fn().mockResolvedValue(true);
  const send = vi
    .fn()
    .mockResolvedValue({ ok: true, messageId: "provider-msg-1" });
  return {
    deps: {
      db: {
        transaction: vi.fn(async (fn: (arg: unknown) => unknown) =>
          fn({ repos: { emailOutbox: { claimDue } } }),
        ),
      },
      repos: { emailOutbox: { reclaimStaleLocks, markSent } },
      provider: { kind: "capture", send },
      config,
      logger,
      workerId: "worker-1",
    },
    send,
    markSent,
    claimDue,
    reclaimStaleLocks,
  };
};

describe("tickOnce (email outbox backstop sweep)", () => {
  it("claims a due queued row and sends it", async () => {
    const { deps, send, markSent } = makeDeps([queuedRow()]);

    const result = await tickOnce({
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      db: deps.db as any,
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      repos: deps.repos as any,
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      provider: deps.provider as any,
      config,
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      logger: deps.logger as any,
      workerId: "worker-1",
    });

    expect(send).toHaveBeenCalledOnce();
    expect(markSent).toHaveBeenCalled();
    expect(result.claimed).toBe(1);
    expect(result.sent).toBe(1);
  });

  // Idempotency: the sweep only processes rows it can claim. Completed (`sent`)
  // rows fall outside `claimDue`'s due-queued/failed predicate, so an empty
  // claim means nothing is sent — the backstop never re-sends a delivered row.
  it("sends nothing when no row is claimable", async () => {
    const { deps, send, markSent } = makeDeps([]);

    const result = await tickOnce({
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      db: deps.db as any,
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      repos: deps.repos as any,
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      provider: deps.provider as any,
      config,
      // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused orchestration test
      logger: deps.logger as any,
      workerId: "worker-1",
    });

    expect(send).not.toHaveBeenCalled();
    expect(markSent).not.toHaveBeenCalled();
    expect(result.claimed).toBe(0);
    expect(result.sent).toBe(0);
  });
});

describe("sendClaimedEmailRow body-purge guard", () => {
  const now = new Date("2026-06-18T00:00:00.000Z");

  const makeSendDeps = () => {
    const markFailed = vi.fn().mockResolvedValue(true);
    const markSent = vi.fn().mockResolvedValue(true);
    const send = vi
      .fn()
      .mockResolvedValue({ ok: true, messageId: "provider-msg-1" });
    return {
      deps: {
        repos: { emailOutbox: { markFailed, markSent } },
        provider: { kind: "capture", send },
        config,
        logger,
        workerId: "worker-1",
      },
      send,
      markFailed,
      markSent,
    };
  };

  it("marks a purged (null body) row BODY_PURGED without sending", async () => {
    const { deps, send, markFailed } = makeSendDeps();
    const row = { ...queuedRow(), subject: null, html: null, text: null };

    // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused guard test
    const outcome = await sendClaimedEmailRow(deps as any, row as any, now);

    expect(outcome).toBe("failed");
    expect(send).not.toHaveBeenCalled();
    expect(markFailed).toHaveBeenCalledWith(
      expect.objectContaining({ errorCode: "BODY_PURGED" }),
    );
  });

  it("sends a row whose body is a legitimately empty string (not purged)", async () => {
    const { deps, send, markFailed, markSent } = makeSendDeps();
    const row = { ...queuedRow(), subject: "", html: "", text: "" };

    // biome-ignore lint/suspicious/noExplicitAny: faked external deps for a focused guard test
    const outcome = await sendClaimedEmailRow(deps as any, row as any, now);

    expect(outcome).toBe("sent");
    expect(markFailed).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ subject: "", html: "", text: "" }),
    );
    expect(markSent).toHaveBeenCalled();
  });
});
