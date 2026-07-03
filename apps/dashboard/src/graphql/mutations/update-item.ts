import { ItemFieldsFragment } from "@/graphql/fragments/item";
import { graphql } from "@/lib/graphql";

const UpdateItemMutationDocument = graphql(
  `
    mutation UpdateItem($itemId: ID!, $input: UpdateItemInput!) {
      updateItem(itemId: $itemId, input: $input) {
        ...ItemFields
      }
    }
  `,
  [ItemFieldsFragment],
);

export const UpdateItemMutation = graphql.persisted<
  typeof UpdateItemMutationDocument
>("UpdateItem", UpdateItemMutationDocument);
