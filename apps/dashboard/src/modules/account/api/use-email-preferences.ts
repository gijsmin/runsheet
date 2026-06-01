import { useCallback } from "react";
import { useQuery } from "urql";
import { MyEmailPreferencesQuery } from "@/graphql/queries/my-email-preferences";

/** Loads the authenticated user's transactional email preferences. */
export const useEmailPreferences = () => {
  const [result, reexecuteQuery] = useQuery({
    query: MyEmailPreferencesQuery,
  });

  const refetch = useCallback(() => {
    reexecuteQuery({ requestPolicy: "network-only" });
  }, [reexecuteQuery]);

  return {
    preferences: result.data?.myEmailPreferences ?? [],
    fetching: result.fetching,
    error: result.error,
    refetch,
  };
};
