import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

/** A single internal attendee note for the Notes tab. */
export const AttendeeRemarkFragment = graphql(
  `
    fragment AttendeeRemark on AttendeeRemark {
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
