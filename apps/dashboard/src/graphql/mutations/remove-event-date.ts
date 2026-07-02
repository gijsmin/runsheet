import { graphql } from "@/lib/graphql";

export const RemoveEventDateMutation = graphql(`
  mutation RemoveEventDate($eventDateId: ID!) {
    removeEventDate(eventDateId: $eventDateId)
  }
`);
