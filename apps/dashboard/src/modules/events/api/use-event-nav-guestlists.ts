import { useQuery } from "urql";
import { EventNavGuestlistsQuery } from "@/graphql/queries/event-nav-guestlists";
import type { ResultOf } from "@/lib/graphql";

export type EventNavGuestlist = ResultOf<
  typeof EventNavGuestlistsQuery
>["guestlists"][number];

/**
 * Active guestlists (+ attendee counts) for the event sidebar Attendees section.
 * Pause when the viewer lacks attendee.view/guestlist.view — `attendeeCount`
 * requires attendee.view server-side, so the caller must gate accordingly.
 */
export const useEventNavGuestlists = (
  eventId: string,
  options: { paused?: boolean } = {},
) => {
  const [{ data, fetching }] = useQuery({
    query: EventNavGuestlistsQuery,
    variables: { eventId },
    pause: options.paused === true || eventId.length === 0,
  });

  return { guestlists: data?.guestlists ?? [], fetching };
};
