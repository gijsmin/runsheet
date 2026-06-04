import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { describeRepository } from "../test/helpers/repository-db";
import { createRepositories } from ".";

const minimalQueuedInput = () => ({
  templateKey: "system.test.v1",
  templateVersion: 1,
  recipientEmail: "to@example.com",
  recipientHash: "recipient-hash",
  fromAddress: "from@example.com",
  subject: "Subject",
  html: "<p>Body</p>",
  text: "Body",
});

describeRepository("emailOutbox repository — claimById", (ctx) => {
  const claimById = (id: string, now: Date, workerId = "worker-1") =>
    ctx.db.transaction(async (tx) =>
      createRepositories(tx).emailOutbox.claimById(workerId, id, now),
    );

  it("claims a due queued row by id and marks it processing", async () => {
    const { row } = await ctx.repos.emailOutbox.insertQueued(
      minimalQueuedInput(),
    );

    const claimed = await claimById(row.id, new Date());

    expect(claimed?.id).toBe(row.id);
    expect(claimed?.status).toBe("processing");
    expect(claimed?.lockedBy).toBe("worker-1");
  });

  it("returns null for an already-sent row (idempotent trigger no-op)", async () => {
    const { row } = await ctx.repos.emailOutbox.insertQueued(
      minimalQueuedInput(),
    );
    await claimById(row.id, new Date());
    await ctx.repos.emailOutbox.markSent({
      id: row.id,
      workerId: "worker-1",
      provider: "capture",
      providerMessageId: "msg-1",
      sentAt: new Date(),
      bodyPurgeAt: new Date(Date.now() + 60_000),
    });

    const again = await claimById(row.id, new Date(), "worker-2");

    expect(again).toBeNull();
  });

  it("returns null for an unknown id", async () => {
    const result = await claimById(randomUUID(), new Date());
    expect(result).toBeNull();
  });

  it("returns null when the row is not yet due", async () => {
    const { row } = await ctx.repos.emailOutbox.insertQueued({
      ...minimalQueuedInput(),
      nextAttemptAt: new Date(Date.now() + 60_000),
    });

    const result = await claimById(row.id, new Date());

    expect(result).toBeNull();
  });

  it("returns null for a processing row whose lock is still fresh", async () => {
    const { row } = await ctx.repos.emailOutbox.insertQueued({
      ...minimalQueuedInput(),
      // Anchor the due time to the fixed clock below so the first claim
      // succeeds regardless of the real wall clock.
      nextAttemptAt: new Date("2026-05-20T09:00:00.000Z"),
    });
    const lockedAt = new Date("2026-05-20T10:00:00.000Z");
    await claimById(row.id, lockedAt, "worker-1");

    const result = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).emailOutbox.claimById(
        "worker-2",
        row.id,
        new Date("2026-05-20T10:01:00.000Z"),
        { staleProcessingCutoff: new Date("2026-05-20T09:59:00.000Z") },
      ),
    );

    expect(result).toBeNull();
  });

  it("reclaims a stale processing row by id once the lease cutoff has passed", async () => {
    const { row } = await ctx.repos.emailOutbox.insertQueued({
      ...minimalQueuedInput(),
      // Anchor the due time to the fixed clock below so the first claim
      // succeeds regardless of the real wall clock.
      nextAttemptAt: new Date("2026-05-20T09:00:00.000Z"),
    });
    const lockedAt = new Date("2026-05-20T10:00:00.000Z");
    await claimById(row.id, lockedAt, "worker-1");

    const claimed = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).emailOutbox.claimById(
        "worker-2",
        row.id,
        new Date("2026-05-20T10:03:00.000Z"),
        { staleProcessingCutoff: new Date("2026-05-20T10:02:00.000Z") },
      ),
    );

    expect(claimed?.id).toBe(row.id);
    expect(claimed?.status).toBe("processing");
    expect(claimed?.lockedBy).toBe("worker-2");
  });
});
