import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

/** A single internal attendee note for the Notes tab. */
export const AttendeeNoteFragment = graphql(
  `
    fragment AttendeeNote on AttendeeNote {
      id
      body
      createdBy {
        ...UserFields
      }
      createdByTitle
      createdAt
      updatedAt
    }
  `,
  [UserFieldsFragment],
);
