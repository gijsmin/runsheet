import { ActivityConnectionFieldsFragment } from "@/graphql/fragments/activity-connection";
import { graphql } from "@/lib/graphql";

/**
 * Loads the cursor-backed activity connection for a single attendee (Activity
 * tab). Reuses the shared `ActivityLogEntry` row fragment; nodes carry the same
 * shape as workspace activity.
 */
const AttendeeActivityQueryDocument = graphql(
  `
    query AttendeeActivity($attendeeId: ID!, $first: Int, $after: String) {
      attendeeActivity(attendeeId: $attendeeId, first: $first, after: $after) {
        ...ActivityConnectionFields
      }
    }
  `,
  [ActivityConnectionFieldsFragment],
);

export const AttendeeActivityQuery = graphql.persisted<
  typeof AttendeeActivityQueryDocument
>("AttendeeActivity", AttendeeActivityQueryDocument);
