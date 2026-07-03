import { EventMembershipRowFragment } from "@/graphql/fragments/event-membership-row";
import { graphql } from "@/lib/graphql";

const GrantEventMembershipMutationDocument = graphql(
  `
    mutation GrantEventMembership($input: GrantEventMembershipInput!) {
      grantEventMembership(input: $input) {
        ...EventMembershipRow
      }
    }
  `,
  [EventMembershipRowFragment],
);

export const GrantEventMembershipMutation = graphql.persisted<
  typeof GrantEventMembershipMutationDocument
>("GrantEventMembership", GrantEventMembershipMutationDocument);
