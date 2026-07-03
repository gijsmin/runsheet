import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const AssignItemMutationDocument = graphql(
  `
    mutation AssignItem($attendeeId: ID!, $input: AssignItemInput!) {
      assignItem(attendeeId: $attendeeId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const AssignItemMutation = graphql.persisted<
  typeof AssignItemMutationDocument
>("AssignItem", AssignItemMutationDocument);
