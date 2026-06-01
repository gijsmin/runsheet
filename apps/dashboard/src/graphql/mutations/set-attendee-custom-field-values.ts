import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const SetAttendeeCustomFieldValuesMutation = graphql(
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
