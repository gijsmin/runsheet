import { EventSettingsMembershipRowFragment } from "@/graphql/fragments/event-settings-membership-row";
import { graphql } from "@/lib/graphql";

/** Lists the explicit memberships for one event (requires `event.members.manage`). */
const EventMembershipsQueryDocument = graphql(
  `
    query EventMemberships(
      $workspaceId: ID!
      $filter: EventMembershipFilter!
    ) {
      eventMemberships(workspaceId: $workspaceId, filter: $filter) {
        ...EventSettingsMembershipRow
      }
    }
  `,
  [EventSettingsMembershipRowFragment],
);

export const EventMembershipsQuery = graphql.persisted<
  typeof EventMembershipsQueryDocument
>("EventMemberships", EventMembershipsQueryDocument);
