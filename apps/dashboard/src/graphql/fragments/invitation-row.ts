import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

/** Composes invitation list data with grant, event date, and inviter details. */
export const InvitationRowFragment = graphql(
  `
    fragment InvitationRow on WorkspaceInvitation {
      id
      email
      expiresAt
      acceptedAt
      revokedAt
      status
      createdAt
      updatedAt
      role {
        id
        name
        description
        key
        scope
        isSystem
        permissions {
          key
        }
      }
      eventAccessSummary {
        allEvents
        specificEventCount
      }
      eventGrants {
        event {
          id
          name
          status
          scheduleState
          permissions
          archivedAt
          deletedAt
          dates {
            ...EventDateFields
          }
        }
        role {
          id
          name
          description
          key
          scope
          isSystem
          isDeleted
          permissions {
            key
          }
        }
        grantedBy {
          ...UserFields
        }
        createdAt
      }
      invitedBy {
        ...UserFields
      }
    }
  `,
  [EventDateFieldsFragment, UserFieldsFragment],
);
