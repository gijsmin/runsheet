import { PartnerRowFieldsFragment } from "@/graphql/fragments/partner-row";
import { graphql } from "@/lib/graphql";

export const WorkspacePartnersQuery = graphql(
  `
    query WorkspacePartners($workspaceId: ID!, $filter: PartnersFilter) {
      partners(workspaceId: $workspaceId, filter: $filter) {
        ...PartnerRowFields
      }
    }
  `,
  [PartnerRowFieldsFragment],
);
