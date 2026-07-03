import { ItemFieldsFragment } from "@/graphql/fragments/item";
import { graphql } from "@/lib/graphql";

const ArchiveItemMutationDocument = graphql(
  `
    mutation ArchiveItem($itemId: ID!) {
      archiveItem(itemId: $itemId) {
        ...ItemFields
      }
    }
  `,
  [ItemFieldsFragment],
);

export const ArchiveItemMutation = graphql.persisted<
  typeof ArchiveItemMutationDocument
>("ArchiveItem", ArchiveItemMutationDocument);
