import { ItemFieldsFragment } from "@/graphql/fragments/item";
import { graphql } from "@/lib/graphql";

const RestoreItemMutationDocument = graphql(
  `
    mutation RestoreItem($itemId: ID!) {
      restoreItem(itemId: $itemId) {
        ...ItemFields
      }
    }
  `,
  [ItemFieldsFragment],
);

export const RestoreItemMutation = graphql.persisted<
  typeof RestoreItemMutationDocument
>("RestoreItem", RestoreItemMutationDocument);
