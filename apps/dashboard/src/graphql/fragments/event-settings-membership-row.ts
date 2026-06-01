import { graphql } from "@/lib/graphql";

/**
 * Member-centric event-membership row for the event Settings → Memberships list
 * (who has explicit access to this event), distinct from the event-centric
 * `EventMembershipRow` used by the workspace member drawer.
 */
export const EventSettingsMembershipRowFragment = graphql(`
  fragment EventSettingsMembershipRow on EventMembership {
    id
    createdAt
    workspaceMember {
      id
      status
      user {
        id
        email
        firstName
        lastName
        avatar {
          id
          url
        }
      }
    }
    role {
      id
      name
      key
      scope
    }
    createdBy {
      id
      firstName
      lastName
    }
  }
`);
