import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { workspaces } from "../schema/workspaces";
import { describeRepository } from "../test/helpers/repository-db";
import { createRepositories } from ".";

describeRepository("billingActionOutbox repository", (ctx) => {
  it("enqueues an action transactionally", async () => {
    const workspace = await insertWorkspace();
    const row = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.createPending({
        workspaceId: workspace.id,
        actionType: "cancel_subscription_at_period_end",
        stripeSubscriptionId: "sub_repo_1",
      }),
    );

    const rows = await ctx.repos.billingActionOutbox.listAll();

    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe(row.id);
    expect(rows[0]?.status).toBe("pending");
  });

  it("claims due pending rows in retry order", async () => {
    const workspace = await insertWorkspace();
    const later = await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: "cancel_subscription_at_period_end",
      nextRetryAt: new Date("2026-05-20T10:02:00.000Z"),
    });
    const earlier = await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: "cancel_subscription_at_period_end",
      nextRetryAt: new Date("2026-05-20T10:01:00.000Z"),
    });

    const claimed = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimDue(
        "worker-1",
        10,
        new Date("2026-05-20T10:03:00.000Z"),
      ),
    );

    expect(claimed.map((row) => row.id)).toEqual([earlier.id, later.id]);
    expect(new Set(claimed.map((row) => row.status))).toEqual(
      new Set(["processing"]),
    );
  });

  it("claims due failed rows", async () => {
    const workspace = await insertWorkspace();
    const row = await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: "cancel_subscription_at_period_end",
    });
    await ctx.repos.billingActionOutbox.markFailed({
      id: row.id,
      attempts: 1,
      nextRetryAt: new Date("2026-05-20T10:00:00.000Z"),
      lastErrorRedacted: "Error: redacted",
      updatedAt: new Date("2026-05-20T09:00:00.000Z"),
    });

    const claimed = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimDue(
        "worker-1",
        10,
        new Date("2026-05-20T10:01:00.000Z"),
      ),
    );

    expect(claimed.map((claimedRow) => claimedRow.id)).toEqual([row.id]);
  });

  it("ignores rows with future next_retry_at", async () => {
    const workspace = await insertWorkspace();
    await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: "cancel_subscription_at_period_end",
      nextRetryAt: new Date("2026-05-20T10:02:00.000Z"),
    });

    const claimed = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimDue(
        "worker-1",
        10,
        new Date("2026-05-20T10:01:00.000Z"),
      ),
    );

    expect(claimed).toEqual([]);
  });

  it("does not claim already-processing rows twice", async () => {
    const workspace = await insertWorkspace();
    await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: "cancel_subscription_at_period_end",
      nextRetryAt: new Date("2026-05-20T10:00:00.000Z"),
    });

    const firstClaim = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimDue(
        "worker-1",
        10,
        new Date("2026-05-20T10:01:00.000Z"),
      ),
    );
    const secondClaim = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimDue(
        "worker-2",
        10,
        new Date("2026-05-20T10:01:00.000Z"),
      ),
    );

    expect(firstClaim).toHaveLength(1);
    expect(secondClaim).toHaveLength(0);
  });

  it("finds active duplicate producer work but ignores processed rows", async () => {
    const workspace = await insertWorkspace();
    const pending = await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: "cancel_subscription_at_period_end",
    });

    const active =
      await ctx.repos.billingActionOutbox.findActiveByWorkspaceAndAction({
        workspaceId: workspace.id,
        actionType: "cancel_subscription_at_period_end",
      });
    expect(active?.id).toBe(pending.id);

    await ctx.repos.billingActionOutbox.markProcessed({
      id: pending.id,
      processedAt: new Date("2026-05-20T10:00:00.000Z"),
    });
    const afterProcessed =
      await ctx.repos.billingActionOutbox.findActiveByWorkspaceAndAction({
        workspaceId: workspace.id,
        actionType: "cancel_subscription_at_period_end",
      });
    expect(afterProcessed).toBeNull();
  });

  it("claims a due pending row by id and marks it processing", async () => {
    const workspace = await insertWorkspace();
    const row = await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: "cancel_subscription_at_period_end",
      nextRetryAt: new Date("2026-05-20T10:00:00.000Z"),
    });

    const claimed = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimById(
        "worker-1",
        row.id,
        new Date("2026-05-20T10:01:00.000Z"),
      ),
    );

    expect(claimed?.id).toBe(row.id);
    expect(claimed?.status).toBe("processing");
    expect(claimed?.lockedBy).toBe("worker-1");
  });

  it("returns null when claiming an already-processed row by id", async () => {
    const workspace = await insertWorkspace();
    const row = await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: "cancel_subscription_at_period_end",
    });
    await ctx.repos.billingActionOutbox.markProcessed({
      id: row.id,
      processedAt: new Date("2026-05-20T10:00:00.000Z"),
    });

    const claimed = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimById(
        "worker-1",
        row.id,
        new Date("2026-05-20T10:01:00.000Z"),
      ),
    );

    expect(claimed).toBeNull();
  });

  it("returns null when claiming an unknown id", async () => {
    const claimed = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimById(
        "worker-1",
        randomUUID(),
        new Date(),
      ),
    );
    expect(claimed).toBeNull();
  });

  it("returns null for a processing row whose lock is still fresh", async () => {
    const workspace = await insertWorkspace();
    const row = await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: "cancel_subscription_at_period_end",
      nextRetryAt: new Date("2026-05-20T10:00:00.000Z"),
    });
    await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimById(
        "worker-1",
        row.id,
        new Date("2026-05-20T10:01:00.000Z"),
      ),
    );

    const claimed = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimById(
        "worker-2",
        row.id,
        new Date("2026-05-20T10:02:00.000Z"),
        { staleProcessingCutoff: new Date("2026-05-20T09:59:00.000Z") },
      ),
    );

    expect(claimed).toBeNull();
  });

  it("reclaims a stale processing row by id once the lease cutoff has passed", async () => {
    const workspace = await insertWorkspace();
    const row = await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: "cancel_subscription_at_period_end",
      nextRetryAt: new Date("2026-05-20T10:00:00.000Z"),
    });
    await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimById(
        "worker-1",
        row.id,
        new Date("2026-05-20T10:01:00.000Z"),
      ),
    );

    const claimed = await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimById(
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

  it("reports outbox health counts and the oldest pending age", async () => {
    const workspace = await insertWorkspace();
    const action = "cancel_subscription_at_period_end";
    const claimAt = new Date("2026-05-20T10:05:00.000Z");

    // One left pending (drives oldest-pending age + the stuck-queued signal).
    await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: action,
    });
    // One held processing.
    const processing = await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: action,
      nextRetryAt: new Date("2026-05-20T10:00:00.000Z"),
    });
    await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimById(
        "worker-1",
        processing.id,
        claimAt,
      ),
    );
    // One recently failed.
    const failed = await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: action,
      nextRetryAt: new Date("2026-05-20T10:00:00.000Z"),
    });
    await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimById(
        "worker-1",
        failed.id,
        claimAt,
      ),
    );
    await ctx.repos.billingActionOutbox.markFailed({
      id: failed.id,
      attempts: 1,
      nextRetryAt: new Date(claimAt.getTime() + 60_000),
      lastErrorRedacted: "stripe error",
      expectedLockedBy: "worker-1",
    });
    // One exhausted.
    const exhausted = await ctx.repos.billingActionOutbox.createPending({
      workspaceId: workspace.id,
      actionType: action,
      nextRetryAt: new Date("2026-05-20T10:00:00.000Z"),
    });
    await ctx.db.transaction(async (tx) =>
      createRepositories(tx).billingActionOutbox.claimById(
        "worker-1",
        exhausted.id,
        claimAt,
      ),
    );
    await ctx.repos.billingActionOutbox.markExhausted({
      id: exhausted.id,
      attempts: 6,
      lastErrorRedacted: "stripe error",
      expectedLockedBy: "worker-1",
    });

    const health = await ctx.repos.billingActionOutbox.health(
      new Date(Date.now() - 60_000),
    );

    expect(health.pendingCount).toBe(1);
    expect(health.processingCount).toBe(1);
    expect(health.failedRecentCount).toBe(1);
    expect(health.exhaustedCount).toBe(1);
    expect(health.oldestPendingAgeMs).not.toBeNull();
    expect(health.oldestPendingAgeMs ?? -1).toBeGreaterThanOrEqual(0);
  });

  it("reports a null oldest pending age when nothing is pending", async () => {
    const health = await ctx.repos.billingActionOutbox.health(new Date());

    expect(health.pendingCount).toBe(0);
    expect(health.oldestPendingAgeMs).toBeNull();
  });

  const insertWorkspace = async () => {
    const [workspace] = await ctx.db
      .insert(workspaces)
      .values({
        name: "Repo Workspace",
        slug: `repo-workspace-${randomUUID()}`,
      })
      .returning();
    if (!workspace) throw new Error("insertWorkspace returned no rows");
    return workspace;
  };
});
