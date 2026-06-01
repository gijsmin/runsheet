import { PlanLimitsFragment } from "@/graphql/fragments/plan-limits";
import { graphql } from "@/lib/graphql";

export const PlanFragment = graphql(
  `
    fragment PlanFields on Plan {
      key
      displayName
      monthlyPriceCents
      yearlyMonthlyPriceCents
      currency
      limits {
        ...PlanLimitsFields
      }
      features {
        customFields
      }
    }
  `,
  [PlanLimitsFragment],
);
