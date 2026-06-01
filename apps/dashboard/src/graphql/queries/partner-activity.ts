import { WorkspaceActivityRowFragment } from "@/graphql/fragments/workspace-activity-row";
import { graphql } from "@/lib/graphql";

/**
 * Loads the cursor-backed activity connection for a single partner (Activity
 * tab). Reuses the shared `ActivityLogEntry` row fragment; nodes carry the same
 * shape as workspace and attendee activity.
 */
export const PartnerActivityQuery = graphql(
  `
    query PartnerActivity($partnerId: ID!, $first: Int, $after: String) {
      partnerActivity(partnerId: $partnerId, first: $first, after: $after) {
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
