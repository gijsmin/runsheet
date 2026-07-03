import { PartnerDetailFieldsFragment } from "@/graphql/fragments/partner-detail";
import { graphql } from "@/lib/graphql";

const CreatePartnerMutationDocument = graphql(
  `
    mutation CreatePartner($workspaceId: ID!, $input: CreatePartnerInput!) {
      createPartner(workspaceId: $workspaceId, input: $input) {
        ...PartnerDetailFields
      }
    }
  `,
  [PartnerDetailFieldsFragment],
);

export const CreatePartnerMutation = graphql.persisted<
  typeof CreatePartnerMutationDocument
>("CreatePartner", CreatePartnerMutationDocument);
