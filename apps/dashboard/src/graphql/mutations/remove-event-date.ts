import { graphql } from "@/lib/graphql";

/** Removes an event date; owned by Settings → General (0025). Returns the removed date id. */
export const RemoveEventDateMutation = graphql(`
  mutation RemoveEventDate($eventDateId: ID!) {
    removeEventDate(eventDateId: $eventDateId)
  }
`);
