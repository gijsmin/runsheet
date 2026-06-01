import { useEffect } from "react";
import { useQuery } from "urql";
import { WorkspaceBillingQuery } from "@/graphql/queries/workspace-billing";
import { extractAppError } from "@/lib/app-error";
import type { ResultOf } from "@/lib/graphql";

export type WorkspaceBillingRecord = NonNullable<
  ResultOf<typeof WorkspaceBillingQuery>["workspaceBilling"]
>;

type UseWorkspaceBillingOptions = {
  /** When set, refetch every N ms until the hook unmounts or `paused` flips. */
  pollIntervalMs?: number | undefined;
  /** Skip the initial fetch (e.g. when the workspace context isn't ready). */
  paused?: boolean | undefined;
};

export const useWorkspaceBilling = (
  workspaceId: string,
  options: UseWorkspaceBillingOptions = {},
) => {
  const [{ data, error, fetching }, refetch] = useQuery({
    query: WorkspaceBillingQuery,
    variables: { workspaceId },
    pause: options.paused === true || workspaceId.length === 0,
  });

  useEffect(() => {
    if (!options.pollIntervalMs || options.paused) return;
    if (workspaceId.length === 0) return;
    const id = setInterval(() => {
      refetch({ requestPolicy: "network-only" });
    }, options.pollIntervalMs);
    return () => clearInterval(id);
  }, [options.pollIntervalMs, options.paused, workspaceId, refetch]);

  return {
    billing: data?.workspaceBilling ?? null,
    error: extractAppError(error),
    fetching,
    refetch,
  };
};
