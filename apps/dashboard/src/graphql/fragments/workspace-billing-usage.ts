import { graphql } from "@/lib/graphql";

export const WorkspaceBillingUsageFragment = graphql(`
  fragment WorkspaceBillingUsageFields on WorkspaceBillingUsage {
    workspaceId
    usagePeriodStart
    largestEventName
    activeEventsUsed
    activeEventsLimit
    largestEventAttendeesUsed
    attendeesPerEventLimit
    largestEventGuestlistsUsed
    guestlistsPerEventLimit
    largestEventPartnerOrdersUsed
    partnerOrdersPerEventLimit
    workspaceUsersUsed
    workspaceUsersLimit
  }
`);
