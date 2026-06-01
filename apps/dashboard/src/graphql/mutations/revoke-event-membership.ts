import { graphql } from "@/lib/graphql";

export const RevokeEventMembershipMutation = graphql(`
  mutation RevokeEventMembership($eventMembershipId: ID!) {
    revokeEventMembership(eventMembershipId: $eventMembershipId)
  }
`);
