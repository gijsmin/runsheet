import { WorkspaceActivityRowFragment } from "@/graphql/fragments/workspace-activity-row";
import { graphql } from "@/lib/graphql";

/**
 * Loads the cursor-backed activity connection for a single attendee (Activity
 * tab). Reuses the shared `ActivityLogEntry` row fragment; nodes carry the same
 * shape as workspace activity.
 */
export const AttendeeActivityQuery = graphql(
  `
    query AttendeeActivity($attendeeId: ID!, $first: Int, $after: String) {
      attendeeActivity(attendeeId: $attendeeId, first: $first, after: $after) {
        totalCount
        pageInfo {
          hasNextPage
          endCursor
        }
        edges {
          cursor
          node {
            ...WorkspaceActivityRow
          }
        }
      }
    }
  `,
  [WorkspaceActivityRowFragment],
);
