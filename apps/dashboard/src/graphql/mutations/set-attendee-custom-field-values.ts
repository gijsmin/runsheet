import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const SetAttendeeCustomFieldValuesMutationDocument = graphql(
  `
    mutation SetAttendeeCustomFieldValues(
      $attendeeId: ID!
      $input: SetAttendeeCustomFieldValuesInput!
    ) {
      setAttendeeCustomFieldValues(attendeeId: $attendeeId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const SetAttendeeCustomFieldValuesMutation = graphql.persisted<
  typeof SetAttendeeCustomFieldValuesMutationDocument
>("SetAttendeeCustomFieldValues", SetAttendeeCustomFieldValuesMutationDocument);
