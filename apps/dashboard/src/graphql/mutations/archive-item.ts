import { ItemFieldsFragment } from "@/graphql/fragments/item";
import { graphql } from "@/lib/graphql";

export const ArchiveItemMutation = graphql(
  `
    mutation ArchiveItem($itemId: ID!) {
      archiveItem(itemId: $itemId) {
        ...ItemFields
      }
    }
  `,
  [ItemFieldsFragment],
);
