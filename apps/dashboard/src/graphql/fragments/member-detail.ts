import { EventMembershipRowFragment } from "@/graphql/fragments/event-membership-row";
import { MemberRowFragment } from "@/graphql/fragments/member-row";
import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

/** Composes the member inspector row with inviter and event-access details. */
export const MemberDetailFragment = graphql(
  `
    fragment MemberDetail on WorkspaceMember {
      ...MemberRow
      invitedBy {
        ...UserFields
      }
      eventMemberships {
        ...EventMembershipRow
      }
    }
  `,
  [EventMembershipRowFragment, MemberRowFragment, UserFieldsFragment],
);
