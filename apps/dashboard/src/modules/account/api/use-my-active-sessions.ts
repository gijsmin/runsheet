import { useCallback } from "react";
import { useQuery } from "urql";
import { MyActiveSessionsQuery } from "@/graphql/queries/my-active-sessions";

/** Loads the caller's active, non-expired authentication sessions. */
export const useMyActiveSessions = () => {
  const [result, reexecuteQuery] = useQuery({
    query: MyActiveSessionsQuery,
  });

  const refetch = useCallback(() => {
    reexecuteQuery({ requestPolicy: "network-only" });
  }, [reexecuteQuery]);

  return {
    sessions: result.data?.myActiveSessions ?? [],
    fetching: result.fetching,
    error: result.error,
    refetch,
  };
};
