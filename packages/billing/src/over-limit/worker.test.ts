import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { runOverLimitReconciliationOnce } from "./worker";

describe("over-limit reconciliation worker", () => {
  it("recomputes active workspaces and logs aggregate stats", async () => {
    const firstWorkspaceId = randomUUID();
    const secondWorkspaceId = randomUUID();
    const { ctx, repos, logger } = makeWorkerContext({
      workspaceIds: [firstWorkspaceId, secondWorkspaceId],
      activeEventsByWorkspace: new Map([
        [firstWorkspaceId, 2],
        [secondWorkspaceId, 1],
      ]),
    });

    const result = await runOverLimitReconciliationOnce(ctx, {
      workerId: "worker-1",
      batchSize: 10,
      logger: logger as never,
    });

    expect(result).toMatchObject({
      workerId: "worker-1",
      scanned: 2,
      recomputed: 2,
      failed: 0,
    });
    expect(repos.workspaceBilling.setOverLimit).toHaveBeenCalledWith({
      workspaceId: firstWorkspaceId,
      overLimit: true,
    });
    expect(repos.workspaceBilling.setOverLimit).toHaveBeenCalledWith({
      workspaceId: secondWorkspaceId,
      overLimit: false,
    });
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        msg: "billing.over_limit_reconciliation.complete",
        scanned: 2,
        recomputed: 2,
        failed: 0,
      }),
    );
  });

  it("advances the keyset cursor across multiple pages until empty", async () => {
    const workspaceIds = Array.from({ length: 5 }, () => randomUUID());
    const { ctx, repos, logger } = makeWorkerContext({ workspaceIds });

    const result = await runOverLimitReconciliationOnce(ctx, {
      workerId: "worker-1",
      batchSize: 2,
      logger: logger as never,
    });

    expect(result).toMatchObject({ scanned: 5, recomputed: 5, failed: 0 });
    // Every workspace across all pages was recomputed exactly once.
    expect(repos.workspaceBilling.setOverLimit).toHaveBeenCalledTimes(5);
    for (const workspaceId of workspaceIds) {
      expect(repos.workspaceBilling.setOverLimit).toHaveBeenCalledWith(
        expect.objectContaining({ workspaceId }),
      );
    }
    // 3 non-empty pages (2+2+1) + 1 terminating empty page.
    expect(
      repos.workspaces.listActiveIdsForBillingReconciliation,
    ).toHaveBeenCalledTimes(4);
    expect(
      repos.workspaces.listActiveIdsForBillingReconciliation,
    ).toHaveBeenLastCalledWith({ afterId: workspaceIds[4], limit: 2 });
  });

  it("continues when one workspace fails to recompute", async () => {
    const failingWorkspaceId = randomUUID();
    const healthyWorkspaceId = randomUUID();
    const { ctx, logger } = makeWorkerContext({
      workspaceIds: [failingWorkspaceId, healthyWorkspaceId],
      missingBillingWorkspaceIds: new Set([failingWorkspaceId]),
    });

    const result = await runOverLimitReconciliationOnce(ctx, {
      workerId: "worker-1",
      batchSize: 10,
      logger: logger as never,
    });

    expect(result).toMatchObject({
      scanned: 2,
      recomputed: 1,
      failed: 1,
    });
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        msg: "billing.over_limit_reconciliation.workspace_failed",
        workspace_id: failingWorkspaceId,
      }),
    );
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({
        msg: "billing.over_limit_reconciliation.complete",
        failed: 1,
      }),
    );
  });
});

const makeWorkerContext = (args: {
  workspaceIds: string[];
  activeEventsByWorkspace?: Map<string, number>;
  missingBillingWorkspaceIds?: Set<string>;
}) => {
  const repos = {
    workspaces: {
      listActiveIdsForBillingReconciliation: vi.fn(
        async ({ afterId, limit }: { afterId?: string; limit: number }) => {
          const start = afterId ? args.workspaceIds.indexOf(afterId) + 1 : 0;
          return args.workspaceIds.slice(start, start + limit);
        },
      ),
    },
    workspaceBilling: {
      findByWorkspaceId: vi.fn(async (workspaceId: string) => {
        if (args.missingBillingWorkspaceIds?.has(workspaceId)) return null;
        return {
          workspaceId,
          planKey: "free",
          billingInterval: null,
          currentPeriodEnd: null,
          createdAt: new Date("2026-05-21T00:00:00.000Z"),
        };
      }),
      setOverLimit: vi.fn(async () => ({})),
    },
    events: {
      countActiveForBillingUsage: vi.fn(
        async (workspaceId: string) =>
          args.activeEventsByWorkspace?.get(workspaceId) ?? 0,
      ),
    },
    workspaceMemberships: {
      countActiveForBillingUsage: vi.fn(async () => 1),
    },
    guestlists: {
      countLargestActiveForWorkspace: vi.fn(async () => ({
        eventId: null,
        eventName: null,
        count: 0,
      })),
    },
    attendees: {
      countLargestActiveForWorkspace: vi.fn(async () => ({
        eventId: null,
        eventName: null,
        count: 0,
      })),
    },
    orders: {
      countLargestForWorkspace: vi.fn(async () => ({
        eventId: null,
        eventName: null,
        count: 0,
      })),
    },
  };
  const logger = {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  };
  const ctx = {
    repos,
    db: {
      transaction: async (
        callback: (input: { repos: typeof repos }) => Promise<unknown>,
      ) => callback({ repos }),
    },
  };

  return { ctx: ctx as never, repos, logger };
};
