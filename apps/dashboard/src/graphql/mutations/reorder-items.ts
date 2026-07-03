import { ItemFieldsFragment } from "@/graphql/fragments/item";
import { graphql } from "@/lib/graphql";

const ReorderItemsMutationDocument = graphql(
  `
    mutation ReorderItems($eventId: ID!, $input: ReorderItemsInput!) {
      reorderItems(eventId: $eventId, input: $input) {
        ...ItemFields
      }
    }
  `,
  [ItemFieldsFragment],
);

export const ReorderItemsMutation = graphql.persisted<
  typeof ReorderItemsMutationDocument
>("ReorderItems", ReorderItemsMutationDocument);
