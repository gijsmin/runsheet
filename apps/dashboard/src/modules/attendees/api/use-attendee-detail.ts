import { useCallback } from "react";
import { useClient, useQuery } from "urql";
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

/** Loads a single attendee's full detail by canonical UUID. */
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
  const client = useClient();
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

  // Awaitable network refetch (`reexecuteQuery` is fire-and-forget). The shared
  // operation key means the reactive query above also receives the fresh result,
  // so a caller can await authoritative data before dropping an optimistic value.
  const refetchAsync = useCallback(
    () =>
      client
        .query(
          AttendeeQuery,
          {
            id: attendeeId ?? "",
            includeRemarks,
            includeRelatedAttendees,
            includeAssignedItems,
          },
          { requestPolicy: "network-only" },
        )
        .toPromise(),
    [
      client,
      attendeeId,
      includeRemarks,
      includeRelatedAttendees,
      includeAssignedItems,
    ],
  );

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
    refetchAsync,
  };
};
