import { ItemFieldsFragment } from "@/graphql/fragments/item";
import { graphql } from "@/lib/graphql";

export const ReorderItemsMutation = graphql(
  `
    mutation ReorderItems($eventId: ID!, $input: ReorderItemsInput!) {
      reorderItems(eventId: $eventId, input: $input) {
        ...ItemFields
      }
    }
  `,
  [ItemFieldsFragment],
);
