import type { Repositories } from "@runsheet/database";
import { getWorkspaceLimitUsage } from "./entitlements";

export type WorkspaceBillingUsage = {
  workspaceId: string;
  usagePeriodStart: Date;
  largestEventName: string | null;
  activeEventsUsed: number;
  activeEventsLimit: number | null;
  largestEventAttendeesUsed: number;
  attendeesPerEventLimit: number | null;
  largestEventGuestlistsUsed: number;
  guestlistsPerEventLimit: number | null;
  largestEventPartnerOrdersUsed: number;
  partnerOrdersPerEventLimit: number | null;
  workspaceUsersUsed: number;
  workspaceUsersLimit: number | null;
};

export const getBillingUsageForWorkspace = async (args: {
  repos: Repositories;
  workspaceId: string;
}): Promise<WorkspaceBillingUsage> => {
  const usage = await getWorkspaceLimitUsage(args.repos, args.workspaceId);

  return {
    workspaceId: args.workspaceId,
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
