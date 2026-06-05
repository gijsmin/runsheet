import { useQuery } from "urql";
import { AttendeeQuery } from "@/graphql/queries/attendee";
import type { ResultOf } from "@/lib/graphql";

export type AttendeeDetailRecord = NonNullable<
  ResultOf<typeof AttendeeQuery>["attendee"]
> & {
  remarks: NonNullable<
    NonNullable<ResultOf<typeof AttendeeQuery>["attendee"]>["remarks"]
  >;
  relatedAttendees: NonNullable<
    NonNullable<ResultOf<typeof AttendeeQuery>["attendee"]>["relatedAttendees"]
  >;
  assignedItems: NonNullable<
    NonNullable<ResultOf<typeof AttendeeQuery>["attendee"]>["assignedItems"]
  >;
};

/**
 * Loads a single attendee's drawer detail by canonical UUID. Pauses when no
 * attendee is selected or the viewer lacks `attendee.view` (wired in Task 10).
 */
export const useAttendeeDetail = ({
  attendeeId,
  includeRemarks,
  includeRelatedAttendees,
  includeAssignedItems,
  pause,
}: {
  attendeeId: string | null;
  includeRemarks: boolean;
  includeRelatedAttendees: boolean;
  includeAssignedItems: boolean;
  pause?: boolean | undefined;
}) => {
  const [result, reexecuteQuery] = useQuery({
    query: AttendeeQuery,
    variables: {
      id: attendeeId ?? "",
      includeRemarks,
      includeRelatedAttendees,
      includeAssignedItems,
    },
    pause: pause === true || !attendeeId,
  });
  const attendee = result.data?.attendee;

  return {
    attendee: attendee
      ? ({
          ...attendee,
          remarks: attendee.remarks ?? [],
          relatedAttendees: attendee.relatedAttendees ?? [],
          assignedItems: attendee.assignedItems ?? [],
        } satisfies AttendeeDetailRecord)
      : null,
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};
