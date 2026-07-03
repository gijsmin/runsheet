import { ActivityConnectionFieldsFragment } from "@/graphql/fragments/activity-connection";
import { graphql } from "@/lib/graphql";

/**
 * Loads the cursor-backed activity connection for a single partner (Activity
 * tab). Reuses the shared `ActivityLogEntry` row fragment; nodes carry the same
 * shape as workspace and attendee activity.
 */
const PartnerActivityQueryDocument = graphql(
  `
    query PartnerActivity($partnerId: ID!, $first: Int, $after: String) {
      partnerActivity(partnerId: $partnerId, first: $first, after: $after) {
        ...ActivityConnectionFields
      }
    }
  `,
  [ActivityConnectionFieldsFragment],
);

export const PartnerActivityQuery = graphql.persisted<
  typeof PartnerActivityQueryDocument
>("PartnerActivity", PartnerActivityQueryDocument);
