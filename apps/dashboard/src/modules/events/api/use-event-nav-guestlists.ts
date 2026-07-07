import { useEffect } from "react";
import { useQuery } from "urql";
import { EventNavGuestlistsQuery } from "@/graphql/queries/event-nav-guestlists";
import { subscribeEventNavCountsStale } from "@/lib/event-nav-counts";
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
  const paused = options.paused === true || eventId.length === 0;
  const [{ data, fetching }, reexecuteQuery] = useQuery({
    query: EventNavGuestlistsQuery,
    variables: { eventId },
    pause: paused,
  });

  // Persisted operations omit `__typename`, so urql's document cache can't refetch
  // these counts when an attendee is created/removed/moved. Attendee mutations
  // broadcast a stale signal; refetch from network on it.
  useEffect(() => {
    if (paused) return;
    return subscribeEventNavCountsStale(() => {
      reexecuteQuery({ requestPolicy: "network-only" });
    });
  }, [paused, reexecuteQuery]);

  return { guestlists: data?.guestlists ?? [], fetching };
};
