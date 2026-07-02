import type { QueryResolvers } from "@generated/resolvers";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { getWorkspaceLimitUsage } from "../entitlements";

export const workspaceBillingUsageResolver: NonNullable<
  QueryResolvers["workspaceBillingUsage"]
> = async (_parent, { workspaceId }, ctx) => {
  await requireWorkspacePermission(ctx, workspaceId, "workspace.billing.view");

  const usage = await getWorkspaceLimitUsage(ctx.repos, workspaceId);
  return {
    workspaceId,
    usagePeriodStart: usage.usagePeriodStart,
    largestEventName: usage.largestEventName,
    activeEventsUsed: usage.counts.activeEvents,
    activeEventsLimit: usage.limits.activeEvents,
    largestEventAttendeesUsed: usage.counts.largestEventAttendees,
    attendeesPerEventLimit: usage.limits.attendeesPerEvent,
    largestEventGuestlistsUsed: usage.counts.largestEventGuestlists,
    guestlistsPerEventLimit: usage.limits.guestlistsPerEvent,
    largestEventPartnerOrdersUsed: usage.counts.largestEventPartnerOrders,
    partnerOrdersPerEventLimit: usage.limits.partnerOrdersPerEvent,
    workspaceUsersUsed: usage.counts.workspaceUsers,
    workspaceUsersLimit: usage.limits.workspaceUsers,
  };
};
