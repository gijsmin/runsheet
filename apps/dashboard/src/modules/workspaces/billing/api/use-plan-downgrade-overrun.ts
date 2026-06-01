import { useQuery } from "urql";
import { PlanDowngradeOverrunQuery } from "@/graphql/queries/plan-downgrade-overrun";
import { extractAppError } from "@/lib/app-error";
import type { VariablesOf } from "@/lib/graphql";

type PlanKey = VariablesOf<typeof PlanDowngradeOverrunQuery>["targetPlanKey"];

type Options = {
  paused?: boolean | undefined;
};

export const usePlanDowngradeOverrun = (
  workspaceId: string,
  targetPlanKey: PlanKey | null,
  options: Options = {},
) => {
  const paused =
    options.paused === true || workspaceId.length === 0 || !targetPlanKey;
  const [{ data, error, fetching }, refetch] = useQuery({
    query: PlanDowngradeOverrunQuery,
    variables: {
      workspaceId,
      targetPlanKey: targetPlanKey ?? "FREE",
    },
    pause: paused,
    requestPolicy: "network-only",
  });

  return {
    overrun: data?.planDowngradeOverrun ?? null,
    error: extractAppError(error),
    fetching,
    refetch,
  };
};
