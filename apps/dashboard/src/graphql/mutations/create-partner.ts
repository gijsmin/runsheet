import { PartnerDetailFieldsFragment } from "@/graphql/fragments/partner-detail";
import { graphql } from "@/lib/graphql";

export const CreatePartnerMutation = graphql(
  `
    mutation CreatePartner($workspaceId: ID!, $input: CreatePartnerInput!) {
      createPartner(workspaceId: $workspaceId, input: $input) {
        ...PartnerDetailFields
      }
    }
  `,
  [PartnerDetailFieldsFragment],
);
