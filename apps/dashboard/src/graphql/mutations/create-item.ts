import { ItemFieldsFragment } from "@/graphql/fragments/item";
import { graphql } from "@/lib/graphql";

const CreateItemMutationDocument = graphql(
  `
    mutation CreateItem($eventId: ID!, $input: CreateItemInput!) {
      createItem(eventId: $eventId, input: $input) {
        ...ItemFields
      }
    }
  `,
  [ItemFieldsFragment],
);

export const CreateItemMutation = graphql.persisted<
  typeof CreateItemMutationDocument
>("CreateItem", CreateItemMutationDocument);
