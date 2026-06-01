import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const AssignItemMutation = graphql(
  `
    mutation AssignItem($attendeeId: ID!, $input: AssignItemInput!) {
      assignItem(attendeeId: $attendeeId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
