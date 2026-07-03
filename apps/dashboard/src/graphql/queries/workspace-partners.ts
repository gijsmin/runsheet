import { PartnerRowFieldsFragment } from "@/graphql/fragments/partner-row";
import { graphql } from "@/lib/graphql";

const WorkspacePartnersQueryDocument = graphql(
  `
    query WorkspacePartners($workspaceId: ID!, $filter: PartnersFilter) {
      partners(workspaceId: $workspaceId, filter: $filter) {
        ...PartnerRowFields
      }
    }
  `,
  [PartnerRowFieldsFragment],
);

export const WorkspacePartnersQuery = graphql.persisted<
  typeof WorkspacePartnersQueryDocument
>("WorkspacePartners", WorkspacePartnersQueryDocument);
