import { randomUUID } from "node:crypto";
import type { Repositories } from "@runsheet/database";
import { describe, expect, it, vi } from "vitest";
import { recomputeOverLimit } from "./recompute";

const workspaceId = randomUUID();

const fakeRepos = (args: {
  activeEvents: number;
  workspaceUsers: number;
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
});
