import { randomUUID } from "node:crypto";
import type { Repositories } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import { afterEach, describe, expect, it, vi } from "vitest";
import { recomputeOverLimit } from "./recompute";

const workspaceId = randomUUID();

const fakeRepos = (args: {
  activeEvents: number;
  workspaceUsers: number;
  previousOverLimit?: boolean;
  setOverLimit: (input: {
    workspaceId: string;
    overLimit: boolean;
  }) => Promise<unknown>;
}): Repositories =>
  ({
    workspaceBilling: {
      findByWorkspaceId: async () => ({
        workspaceId,
        planKey: "free",
        billingInterval: null,
        currentPeriodEnd: null,
        createdAt: new Date("2026-05-21T00:00:00.000Z"),
        overLimit: args.previousOverLimit ?? false,
      }),
      setOverLimit: args.setOverLimit,
    },
    events: {
      countActiveForBillingUsage: async () => args.activeEvents,
    },
    workspaceMemberships: {
      countActiveForBillingUsage: async () => args.workspaceUsers,
    },
    guestlists: {
      countLargestActiveForWorkspace: async () => ({
        eventId: null,
        eventName: null,
        count: 0,
      }),
    },
    attendees: {
      countLargestActiveForWorkspace: async () => ({
        eventId: null,
        eventName: null,
        count: 0,
      }),
    },
    orders: {
      countLargestForWorkspace: async () => ({
        eventId: null,
        eventName: null,
        count: 0,
      }),
    },
  }) as unknown as Repositories;

describe("recomputeOverLimit", () => {
  it("updates only the workspace over-limit flag from the shared usage model", async () => {
    const setOverLimit = vi.fn(async () => null);

    await recomputeOverLimit(
      fakeRepos({
        activeEvents: 2,
        workspaceUsers: 1,
        setOverLimit,
      }),
      workspaceId,
    );

    expect(setOverLimit).toHaveBeenCalledWith({
      workspaceId,
      overLimit: true,
    });
  });

  it("clears the flag when all current usage fits the plan", async () => {
    const setOverLimit = vi.fn(async () => null);

    await recomputeOverLimit(
      fakeRepos({
        activeEvents: 1,
        workspaceUsers: 1,
        setOverLimit,
      }),
      workspaceId,
    );

    expect(setOverLimit).toHaveBeenCalledWith({
      workspaceId,
      overLimit: false,
    });
  });

  describe("AC15 transition logs", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    const emittedEvents = (
      spy: ReturnType<typeof vi.spyOn>,
    ): Array<string | undefined> =>
      spy.mock.calls.map(
        (call: unknown[]) => (call[0] as { event?: string }).event,
      );

    it("emits over_limit_entered once on a false to true transition", async () => {
      const infoSpy = vi.spyOn(logger, "info").mockImplementation(() => logger);

      await recomputeOverLimit(
        fakeRepos({
          activeEvents: 2,
          workspaceUsers: 1,
          previousOverLimit: false,
          setOverLimit: async () => null,
        }),
        workspaceId,
      );

      expect(
        emittedEvents(infoSpy).filter(
          (event) => event === "billing.over_limit_entered",
        ),
      ).toHaveLength(1);
      expect(emittedEvents(infoSpy)).not.toContain(
        "billing.over_limit_cleared",
      );
    });

    it("emits over_limit_cleared once on a true to false transition", async () => {
      const infoSpy = vi.spyOn(logger, "info").mockImplementation(() => logger);

      await recomputeOverLimit(
        fakeRepos({
          activeEvents: 1,
          workspaceUsers: 1,
          previousOverLimit: true,
          setOverLimit: async () => null,
        }),
        workspaceId,
      );

      expect(
        emittedEvents(infoSpy).filter(
          (event) => event === "billing.over_limit_cleared",
        ),
      ).toHaveLength(1);
      expect(emittedEvents(infoSpy)).not.toContain(
        "billing.over_limit_entered",
      );
    });

    it("emits no transition log when the flag is unchanged (stays over-limit)", async () => {
      const infoSpy = vi.spyOn(logger, "info").mockImplementation(() => logger);

      await recomputeOverLimit(
        fakeRepos({
          activeEvents: 2,
          workspaceUsers: 1,
          previousOverLimit: true,
          setOverLimit: async () => null,
        }),
        workspaceId,
      );

      expect(emittedEvents(infoSpy)).not.toContain(
        "billing.over_limit_entered",
      );
      expect(emittedEvents(infoSpy)).not.toContain(
        "billing.over_limit_cleared",
      );
    });

    it("emits no transition log when the flag is unchanged (stays within limits)", async () => {
      const infoSpy = vi.spyOn(logger, "info").mockImplementation(() => logger);

      await recomputeOverLimit(
        fakeRepos({
          activeEvents: 1,
          workspaceUsers: 1,
          previousOverLimit: false,
          setOverLimit: async () => null,
        }),
        workspaceId,
      );

      expect(emittedEvents(infoSpy)).not.toContain(
        "billing.over_limit_entered",
      );
      expect(emittedEvents(infoSpy)).not.toContain(
        "billing.over_limit_cleared",
      );
    });
  });
});
