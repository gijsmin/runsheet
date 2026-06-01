import { useQuery } from "urql";
import { WorkspaceBillingUsageQuery } from "@/graphql/queries/workspace-billing-usage";
import { extractAppError } from "@/lib/app-error";
import type { ResultOf } from "@/lib/graphql";

export type WorkspaceBillingUsageRecord = NonNullable<
  ResultOf<typeof WorkspaceBillingUsageQuery>["workspaceBillingUsage"]
>;

type Options = {
  paused?: boolean;
};

export const useWorkspaceBillingUsage = (
  workspaceId: string,
  options: Options = {},
) => {
  const [{ data, error, fetching }, refetch] = useQuery({
    query: WorkspaceBillingUsageQuery,
    variables: { workspaceId },
    pause: options.paused === true || workspaceId.length === 0,
  });

  return {
    usage: data?.workspaceBillingUsage ?? null,
    error: extractAppError(error),
    fetching,
    refetch,
  };
};
