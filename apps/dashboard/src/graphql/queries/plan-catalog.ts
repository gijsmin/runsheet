import { PlanFragment } from "@/graphql/fragments/plan";
import { graphql } from "@/lib/graphql";

const PlanCatalogQueryDocument = graphql(
  `
    query PlanCatalog {
      planCatalog {
        ...PlanFields
      }
    }
  `,
  [PlanFragment],
);

export const PlanCatalogQuery = graphql.persisted<
  typeof PlanCatalogQueryDocument
>("PlanCatalog", PlanCatalogQueryDocument);
