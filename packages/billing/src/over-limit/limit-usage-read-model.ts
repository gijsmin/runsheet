import type { BillingInterval, Repositories } from "@runsheet/database";
import {
  billingIntervalSchema,
  getPlanConfig,
  type PlanConfig,
  type PlanKey,
  type PlanLimits,
  planKeySchema,
} from "../plan-catalog";
import { BillingLimitUsageError } from "./errors";

export type ResourceKey =
  | "active_events"
  | "workspace_users"
  | "attendees_per_event"
  | "guestlists_per_event"
  | "partner_orders_per_event";

export type LimitViolation = {
  resource: ResourceKey;
  current: number;
  limit: number;
};

export type WorkspaceLimitUsage = {
  workspaceId: string;
  planKey: PlanKey;
  limits: PlanLimits;
  usagePeriodStart: Date;
  largestEventName: string | null;
  counts: {
    activeEvents: number;
    workspaceUsers: number;
    largestEventAttendees: number;
    largestEventGuestlists: number;
    largestEventPartnerOrders: number;
  };
  violations: LimitViolation[];
};

export type WorkspaceBillingPlanState = {
  workspaceId: string;
  planKey: PlanKey;
  plan: PlanConfig;
  billingInterval: BillingInterval | null;
  currentPeriodEnd: Date | null;
  billingCreatedAt: Date;
};

/** Loads the workspace billing plan and validates the stored plan key. */
export const getWorkspaceBillingPlanState = async (
  repos: Repositories,
  workspaceId: string,
): Promise<WorkspaceBillingPlanState> => {
  const row = await repos.workspaceBilling.findByWorkspaceId(workspaceId);
  if (!row) {
    throw new BillingLimitUsageError(
      "INTERNAL_SERVER_ERROR",
      "Workspace billing row is missing",
    );
  }

  const parsedPlanKey = planKeySchema.safeParse(row.planKey);
  if (!parsedPlanKey.success) {
    throw new BillingLimitUsageError(
      "INTERNAL_SERVER_ERROR",
      "Invalid workspace plan",
    );
  }

  const parsedInterval = row.billingInterval
    ? billingIntervalSchema.safeParse(row.billingInterval)
    : null;

  return {
    workspaceId,
    planKey: parsedPlanKey.data,
    plan: getPlanConfig(parsedPlanKey.data),
    billingInterval: parsedInterval?.success ? parsedInterval.data : null,
    currentPeriodEnd: row.currentPeriodEnd ?? null,
    billingCreatedAt: row.createdAt,
  };
};

/** Reads all plan-limited workspace usage counts from one shared source. */
export const getWorkspaceLimitUsage = async (
  repos: Repositories,
  workspaceId: string,
): Promise<WorkspaceLimitUsage> => {
  const billing = await getWorkspaceBillingPlanState(repos, workspaceId);
  const [
    activeEvents,
    workspaceUsers,
    largestGuestlists,
    largestAttendees,
    largestOrders,
  ] = await Promise.all([
    repos.events.countActiveForBillingUsage(workspaceId),
    repos.workspaceMemberships.countActiveForBillingUsage(workspaceId),
    repos.guestlists.countLargestActiveForWorkspace(workspaceId),
    repos.attendees.countLargestActiveForWorkspace(workspaceId),
    repos.orders.countLargestForWorkspace(workspaceId),
  ]);
  const counts = {
    activeEvents,
    workspaceUsers,
    largestEventAttendees: largestAttendees.count,
    largestEventGuestlists: largestGuestlists.count,
    // Non-deleted orders per event (spec 0032 D9: drafts count; deleting a
    // draft frees the slot).
    largestEventPartnerOrders: largestOrders.count,
  };

  return {
    workspaceId,
    planKey: billing.planKey,
    limits: billing.plan.limits,
    usagePeriodStart: computeUsagePeriodStart({
      billingInterval: billing.billingInterval,
      currentPeriodEnd: billing.currentPeriodEnd,
      billingCreatedAt: billing.billingCreatedAt,
    }),
    largestEventName:
      largestGuestlists.count > 0 ? largestGuestlists.eventName : null,
    counts,
    violations: collectLimitViolations(counts, billing.plan.limits),
  };
};

/** Compares a usage snapshot against arbitrary plan limits. */
export const collectLimitViolations = (
  counts: WorkspaceLimitUsage["counts"],
  limits: PlanLimits,
): LimitViolation[] => {
  const checks: Array<{
    resource: ResourceKey;
    current: number;
    limit: number | null;
  }> = [
    {
      resource: "active_events",
      current: counts.activeEvents,
      limit: limits.activeEvents,
    },
    {
      resource: "workspace_users",
      current: counts.workspaceUsers,
      limit: limits.workspaceUsers,
    },
    {
      resource: "attendees_per_event",
      current: counts.largestEventAttendees,
      limit: limits.attendeesPerEvent,
    },
    {
      resource: "guestlists_per_event",
      current: counts.largestEventGuestlists,
      limit: limits.guestlistsPerEvent,
    },
    {
      resource: "partner_orders_per_event",
      current: counts.largestEventPartnerOrders,
      limit: limits.partnerOrdersPerEvent,
    },
  ];
  return checks.filter(
    (check): check is LimitViolation =>
      check.limit !== null && check.current > check.limit,
  );
};

const computeUsagePeriodStart = (args: {
  billingInterval: BillingInterval | null;
  currentPeriodEnd: Date | null;
  billingCreatedAt: Date;
}): Date => {
  if (args.currentPeriodEnd && args.billingInterval) {
    const start = new Date(args.currentPeriodEnd);
    if (args.billingInterval === "yearly") {
      start.setUTCFullYear(start.getUTCFullYear() - 1);
    } else {
      start.setUTCMonth(start.getUTCMonth() - 1);
    }
    return start;
  }
  return args.billingCreatedAt;
};
