import { useCallback, useEffect, useState } from "react";
import { localDbFailure } from "@/lib/app-error";
import type { AppError } from "@/lib/app-error";
import { devLog } from "@/lib/dev-log";
import type { AppDb } from "./client";
import { getDb } from "./client";
import { type InvalidationScope, subscribeToScopes } from "./invalidation";

type LocalQueryResult<T> = {
  data: T | undefined;
  error: AppError | null;
  reload: () => void;
};

/**
 * Runs a synchronous SQLite read and re-runs it when a subscribed scope is
 * invalidated or a dependency changes. Screens render exclusively from this —
 * GraphQL responses reach them only by being merged into SQLite first.
 */
export const useLocalQuery = <T>(
  queryFn: (db: AppDb) => T,
  deps: readonly unknown[],
  scopes: readonly InvalidationScope[],
): LocalQueryResult<T> => {
  const [state, setState] = useState<{
    data: T | undefined;
    error: AppError | null;
  }>({ data: undefined, error: null });

  const run = useCallback(() => {
    try {
      setState({ data: queryFn(getDb()), error: null });
    } catch (cause) {
      devLog("local-query.failed", { cause: String(cause) });
      setState({
        data: undefined,
        error: localDbFailure("Local query failed", cause),
      });
    }
    // deps is the caller's dependency list by design (mirrors useCallback usage).
  }, deps);

  useEffect(() => {
    run();
    return subscribeToScopes(scopes, run);
    // Scope strings are derived from deps; run already changes with deps.
  }, [run, scopes]);

  return { data: state.data, error: state.error, reload: run };
};
