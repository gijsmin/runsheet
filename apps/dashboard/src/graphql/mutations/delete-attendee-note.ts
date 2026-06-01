import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const DeleteAttendeeNoteMutation = graphql(
  `
    mutation DeleteAttendeeNote($noteId: ID!) {
      deleteAttendeeNote(noteId: $noteId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
