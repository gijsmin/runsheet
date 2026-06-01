import { graphql } from "@/lib/graphql";

export const PlanDowngradeOverrunQuery = graphql(`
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
