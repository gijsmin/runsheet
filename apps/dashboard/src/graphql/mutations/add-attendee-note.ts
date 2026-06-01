import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const AddAttendeeNoteMutation = graphql(
  `
    mutation AddAttendeeNote($attendeeId: ID!, $input: AddAttendeeNoteInput!) {
      addAttendeeNote(attendeeId: $attendeeId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
