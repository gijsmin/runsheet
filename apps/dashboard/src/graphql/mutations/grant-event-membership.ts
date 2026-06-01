import { EventMembershipRowFragment } from "@/graphql/fragments/event-membership-row";
import { graphql } from "@/lib/graphql";

export const GrantEventMembershipMutation = graphql(
  `
    mutation GrantEventMembership($input: GrantEventMembershipInput!) {
      grantEventMembership(input: $input) {
        ...EventMembershipRow
      }
    }
  `,
  [EventMembershipRowFragment],
);
