import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

export const WorkspaceActivityRowFragment = graphql(
  `
    fragment WorkspaceActivityRow on ActivityLogEntry {
      id
      type
      summary
      eventId
      event {
        id
        slug
        name
      }
      actorType
      actorLabel
      actorUserId
      actorUser {
        ...UserFields
      }
      targetType
      targetId
      targetAttendee {
        id
        name
        displayId
      }
      metadata
      createdAt
    }
  `,
  [UserFieldsFragment],
);
