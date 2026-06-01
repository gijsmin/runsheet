import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const CreateAttendeeMutation = graphql(
  `
    mutation CreateAttendee($eventId: ID!, $input: CreateAttendeeInput!) {
      createAttendee(eventId: $eventId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
