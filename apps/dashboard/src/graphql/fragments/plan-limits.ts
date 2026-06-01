import { graphql } from "@/lib/graphql";

export const PlanLimitsFragment = graphql(`
  fragment PlanLimitsFields on PlanLimits {
    activeEvents
    attendeesPerEvent
    guestlistsPerEvent
    partnerOrdersPerEvent
    workspaceUsers
  }
`);
