import { ItemFieldsFragment } from "@/graphql/fragments/item";
import { graphql } from "@/lib/graphql";

export const RestoreItemMutation = graphql(
  `
    mutation RestoreItem($itemId: ID!) {
      restoreItem(itemId: $itemId) {
        ...ItemFields
      }
    }
  `,
  [ItemFieldsFragment],
);
