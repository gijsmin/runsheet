import { ItemFieldsFragment } from "@/graphql/fragments/item";
import { graphql } from "@/lib/graphql";

export const UpdateItemMutation = graphql(
  `
    mutation UpdateItem($itemId: ID!, $input: UpdateItemInput!) {
      updateItem(itemId: $itemId, input: $input) {
        ...ItemFields
      }
    }
  `,
  [ItemFieldsFragment],
);
