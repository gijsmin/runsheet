import { randomUUID } from "node:crypto";
import type { PlanKey } from "@runsheet/billing";
import type { Repositories } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { toGraphQLError } from "@/core/errors/graphql-error";
import { createPlanLimitExceededError } from "../errors";
import {
  assertPlanLimitAllowed,
  canCreateActiveEvent,
  canCreateGuestlist,
  canCreatePartnerOrder,
  canInviteWorkspaceUser,
  getWorkspaceLimitUsage,
  hasFeature,
  planDowngradeOverrun,
} from "../index";

const workspaceId = randomUUID();
const eventId = randomUUID();

type FakeReposOptions = {
  planKey?: PlanKey;
  activeEvents?: number;
  workspaceUsers?: number;
  largestEventAttendees?: number;
  largestEventGuestlists?: number;
  largestEventPartnerOrders?: number;
  eventGuestlists?: number;
  eventOrders?: number;
};

const fakeRepos = (options: FakeReposOptions = {}): Repositories =>
  ({
    workspaceBilling: {
      findByWorkspaceId: async () => ({
        workspaceId,
        planKey: options.planKey ?? "free",
        billingInterval: null,
        currentPeriodEnd: null,
        createdAt: new Date("2026-05-21T00:00:00.000Z"),
      }),
    },
    events: {
      countActiveForBillingUsage: async () => options.activeEvents ?? 0,
      findById: async () => ({
        id: eventId,
        workspaceId,
        deletedAt: null,
      }),
    },
    guestlists: {
      countLargestActiveForWorkspace: async () => ({
        eventId,
        eventName: "Test event",
        count: options.largestEventGuestlists ?? 0,
      }),
      countActiveForEvent: async () => options.eventGuestlists ?? 0,
    },
    attendees: {
      countLargestActiveForWorkspace: async () => ({
        eventId,
        eventName: "Test event",
        count: options.largestEventAttendees ?? 0,
      }),
    },
    workspaceMemberships: {
      countActiveForBillingUsage: async () => options.workspaceUsers ?? 0,
    },
    orders: {
      countLargestForWorkspace: async () => ({
        eventId,
        eventName: "Test event",
        count: options.largestEventPartnerOrders ?? 0,
      }),
      countForEvent: async () => options.eventOrders ?? 0,
    },
  }) as unknown as Repositories;

describe("billing entitlements", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("builds one usage read model with current counts, limits, and violations", async () => {
    const usage = await getWorkspaceLimitUsage(
      fakeRepos({ activeEvents: 2, workspaceUsers: 2 }),
      workspaceId,
    );

    expect(usage.counts).toMatchObject({
      activeEvents: 2,
      workspaceUsers: 2,
      largestEventAttendees: 0,
      largestEventGuestlists: 0,
      largestEventPartnerOrders: 0,
    });
    expect(usage.violations).toEqual([
      { resource: "active_events", current: 2, limit: 1 },
      { resource: "workspace_users", current: 2, limit: 1 },
    ]);
  });

  it("logs billing.limit_rejected with workspace + resource when a limit is hit", () => {
    const infoSpy = vi.spyOn(logger, "info").mockImplementation(() => logger);

    expect(() =>
      assertPlanLimitAllowed(
        { ok: false, resource: "guestlists_per_event", current: 3, limit: 2 },
        { workspaceId },
      ),
    ).toThrow(ApiError);

    expect(infoSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        event: "billing.limit_rejected",
        workspace_id: workspaceId,
        resource: "guestlists_per_event",
        current: 3,
        limit: 2,
      }),
    );
  });

  it("does not log billing.limit_rejected when the check passes", () => {
    const infoSpy = vi.spyOn(logger, "info").mockImplementation(() => logger);

    assertPlanLimitAllowed({ ok: true }, { workspaceId });

    expect(infoSpy).not.toHaveBeenCalledWith(
      expect.objectContaining({ event: "billing.limit_rejected" }),
    );
  });

  it("counts the largest event's attendees toward usage and flags the violation", async () => {
    const usage = await getWorkspaceLimitUsage(
      fakeRepos({ planKey: "free", largestEventAttendees: 51 }),
      workspaceId,
    );

    expect(usage.counts.largestEventAttendees).toBe(51);
    expect(usage.violations).toContainEqual({
      resource: "attendees_per_event",
      current: 51,
      limit: 50,
    });
  });

  it("wraps package limit-usage errors back into the canonical ApiError", async () => {
    const repos = fakeRepos();
    repos.workspaceBilling.findByWorkspaceId = async () => null;

    await expect(
      getWorkspaceLimitUsage(repos, workspaceId),
    ).rejects.toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
      message: "Workspace billing row is missing",
    });

    try {
      await getWorkspaceLimitUsage(repos, workspaceId);
      throw new Error("Expected getWorkspaceLimitUsage to throw");
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      const graphQLError = toGraphQLError(err as ApiError, false);
      expect(graphQLError.message).toBe("Unexpected error");
      expect(graphQLError.extensions).toEqual({
        code: "INTERNAL_SERVER_ERROR",
      });
    }
  });

  it("rejects active-event creates at the current plan limit", async () => {
    const result = await canCreateActiveEvent(
      fakeRepos({ activeEvents: 1 }),
      workspaceId,
    );

    expect(result).toEqual({
      ok: false,
      reason: "limit",
      resource: "active_events",
      current: 1,
      limit: 1,
    });
  });

  it("allows workspace-user invites while under the current plan limit", async () => {
    const result = await canInviteWorkspaceUser(
      fakeRepos({ workspaceUsers: 0 }),
      workspaceId,
    );

    expect(result).toEqual({ ok: true });
  });

  it("rejects guestlist creates at the event plan limit", async () => {
    const result = await canCreateGuestlist(
      fakeRepos({ eventGuestlists: 2 }),
      eventId,
    );

    expect(result).toEqual({
      ok: false,
      reason: "limit",
      resource: "guestlists_per_event",
      current: 2,
      limit: 2,
    });
  });

  it("allows the 3rd partner order and rejects the 4th on Free (drafts count)", async () => {
    await expect(
      canCreatePartnerOrder(fakeRepos({ eventOrders: 2 }), eventId),
    ).resolves.toEqual({ ok: true });

    await expect(
      canCreatePartnerOrder(fakeRepos({ eventOrders: 3 }), eventId),
    ).resolves.toEqual({
      ok: false,
      reason: "limit",
      resource: "partner_orders_per_event",
      current: 3,
      limit: 3,
    });
  });

  it("treats the Scale partner-order limit as unlimited", async () => {
    await expect(
      canCreatePartnerOrder(
        fakeRepos({ planKey: "scale", eventOrders: 10_000 }),
        eventId,
      ),
    ).resolves.toEqual({ ok: true });
  });

  it("treats null limits as unlimited", async () => {
    const result = await canCreateActiveEvent(
      fakeRepos({ planKey: "enterprise", activeEvents: 10_000 }),
      workspaceId,
    );

    expect(result).toEqual({ ok: true });
  });

  it("reads boolean features from the workspace plan", async () => {
    await expect(
      hasFeature(fakeRepos({ planKey: "free" }), workspaceId, "basicCheckIn"),
    ).resolves.toBe(true);
    await expect(
      hasFeature(fakeRepos({ planKey: "free" }), workspaceId, "sso"),
    ).resolves.toBe(false);
  });

  it("computes downgrade overruns against the target plan limits", async () => {
    const result = await planDowngradeOverrun(
      fakeRepos({ planKey: "pro", activeEvents: 4, workspaceUsers: 7 }),
      workspaceId,
      "free",
    );

    expect(result.violations).toEqual([
      { resource: "active_events", current: 4, limit: 1 },
      { resource: "workspace_users", current: 7, limit: 1 },
    ]);
  });

  it("creates a public ApiError whose details survive production GraphQL masking", () => {
    const error = createPlanLimitExceededError({
      resource: "workspace_users",
      current: 1,
      limit: 1,
    });

    const graphQLError = toGraphQLError(error, false);

    expect(graphQLError.extensions).toEqual({
      code: "PLAN_LIMIT_EXCEEDED",
      details: {
        resource: "workspace_users",
        current: 1,
        limit: 1,
      },
    });
  });

  it("asserts plan-limit checks with the canonical ApiError", () => {
    expect(() =>
      assertPlanLimitAllowed({
        ok: false,
        resource: "active_events",
        current: 1,
        limit: 1,
      }),
    ).toThrowError("Plan limit reached");
  });
});
