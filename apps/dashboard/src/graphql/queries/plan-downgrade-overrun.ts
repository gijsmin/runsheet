import { graphql } from "@/lib/graphql";

const PlanDowngradeOverrunQueryDocument = graphql(`
  query PlanDowngradeOverrun($workspaceId: ID!, $targetPlanKey: PlanKey!) {
    planDowngradeOverrun(
      workspaceId: $workspaceId
      targetPlanKey: $targetPlanKey
    ) {
      workspaceId
      targetPlanKey
      violations {
        resource
        current
        targetLimit
      }
    }
  }
`);

export const PlanDowngradeOverrunQuery = graphql.persisted<
  typeof PlanDowngradeOverrunQueryDocument
>("PlanDowngradeOverrun", PlanDowngradeOverrunQueryDocument);
