import { ItemFieldsFragment } from "@/graphql/fragments/item";
import { graphql } from "@/lib/graphql";

export const CreateItemMutation = graphql(
  `
    mutation CreateItem($eventId: ID!, $input: CreateItemInput!) {
      createItem(eventId: $eventId, input: $input) {
        ...ItemFields
      }
    }
  `,
  [ItemFieldsFragment],
);
