import { graphql } from "@/lib/graphql";

const RevokeEventMembershipMutationDocument = graphql(`
  mutation RevokeEventMembership($eventMembershipId: ID!) {
    revokeEventMembership(eventMembershipId: $eventMembershipId)
  }
`);

export const RevokeEventMembershipMutation = graphql.persisted<
  typeof RevokeEventMembershipMutationDocument
>("RevokeEventMembership", RevokeEventMembershipMutationDocument);
