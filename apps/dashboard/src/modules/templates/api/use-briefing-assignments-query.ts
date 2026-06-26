import { useQuery } from "urql";
import { BriefingAssignmentsQuery } from "@/graphql/queries/briefing-assignments";

/**
 * Fetches the briefing-assignment matrix payload (guestlists + briefing-slot
 * assignments + active briefing_page templates) for an event. Paused for viewers
 * without read access so unauthorized callers never hit the network.
 */
export const useBriefingAssignmentsQuery = ({
  eventId,
  pause,
}: {
  eventId: string;
  pause?: boolean | undefined;
}) =>
  useQuery({
    query: BriefingAssignmentsQuery,
    variables: { eventId },
    pause: pause === true,
  });
