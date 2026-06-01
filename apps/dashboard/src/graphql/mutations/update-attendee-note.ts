import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const UpdateAttendeeNoteMutation = graphql(
  `
    mutation UpdateAttendeeNote($noteId: ID!, $input: UpdateAttendeeNoteInput!) {
      updateAttendeeNote(noteId: $noteId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
