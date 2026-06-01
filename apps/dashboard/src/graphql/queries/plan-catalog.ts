import { PlanFragment } from "@/graphql/fragments/plan";
import { graphql } from "@/lib/graphql";

export const PlanCatalogQuery = graphql(
  `
    query PlanCatalog {
      planCatalog {
        ...PlanFields
      }
    }
  `,
  [PlanFragment],
);
