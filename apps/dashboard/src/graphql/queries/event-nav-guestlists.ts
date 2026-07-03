import { graphql } from "@/lib/graphql";

/**
 * Lightweight guestlist list for the event sidebar's Attendees section: identity
 * + per-guestlist attendee count. Separate from the settings `GuestlistsQuery`
 * because `attendeeCount` requires `attendee.view` — this query is only run where
 * that key is present (the sidebar gates it), so the shared fragment stays usable
 * by guestlist-only viewers.
 */
const EventNavGuestlistsQueryDocument = graphql(`
  query EventNavGuestlists($eventId: ID!) {
    guestlists(eventId: $eventId) {
      id
      name
      slug
      color
      codePrefix
      sortOrder
      attendeeCount
    }
  }
`);

export const EventNavGuestlistsQuery = graphql.persisted<
  typeof EventNavGuestlistsQueryDocument
>("EventNavGuestlists", EventNavGuestlistsQueryDocument);
