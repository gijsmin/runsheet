import { parseAttendeeDisplayId } from "@runsheet/validation";
import { useMemo } from "react";
import { useQuery } from "urql";
import { AttendeeByDisplayNumberQuery } from "@/graphql/queries/attendee-by-display-number";
import type { VariablesOf } from "@/lib/graphql";

type AttendeeByDisplayNumberVariables = VariablesOf<
  typeof AttendeeByDisplayNumberQuery
>;

/**
 * Resolves an attendee from a rendered display ID (`CRW-42`) by parsing it with
 * `parseAttendeeDisplayId` and looking it up by `(eventId, displayNumber)`. The
 * prefix is informational, so a stale prefix (after a guestlist move) still
 * resolves. Pauses when the value is not a valid display ID, when no event is
 * set, or when the viewer lacks `attendee.view` (wired in Task 10).
 */
export const useAttendeeByDisplayId = ({
  eventId,
  value,
  includeAssignedItems = false,
  pause,
}: {
  eventId: string | null;
  value: string;
  includeAssignedItems?: boolean | undefined;
  pause?: boolean | undefined;
}) => {
  const parsed = useMemo(() => parseAttendeeDisplayId(value), [value]);
  const enabled = Boolean(eventId) && parsed.ok && pause !== true;

  const [result, reexecuteQuery] = useQuery({
    query: AttendeeByDisplayNumberQuery,
    variables: buildAttendeeByDisplayNumberVariables({
      eventId: eventId ?? "",
      displayNumber: parsed.ok ? parsed.displayNumber : 0,
      includeAssignedItems,
    }),
    pause: !enabled,
  });

  return {
    isDisplayId: parsed.ok,
    attendee: result.data?.attendeeByDisplayNumber ?? null,
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};

export const buildAttendeeByDisplayNumberVariables = ({
  eventId,
  displayNumber,
  includeAssignedItems,
}: {
  eventId: string;
  displayNumber: number;
  includeAssignedItems: boolean;
}): AttendeeByDisplayNumberVariables => ({
  eventId,
  displayNumber,
  includeAssignedItems,
});
