import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useClient } from "urql";
import { WorkspaceActivityQuery } from "@/graphql/queries/workspace-activity";
import type { ResultOf } from "@/lib/graphql";
import { appendActivityPageRows } from "@/modules/activity/lib/activity-feed";
import {
  buildWorkspaceActivityVariables,
  serializeWorkspaceActivitySearch,
  type WorkspaceActivityFilters,
} from "@/modules/activity/lib/activity-search";

export type WorkspaceActivityNode = NonNullable<
  ResultOf<
    typeof WorkspaceActivityQuery
  >["workspaceActivity"]["edges"][number]["node"]
>;

type ActivityPageInfo = {
  endCursor: string | null;
  hasNextPage: boolean;
};

const EMPTY_PAGE_INFO: ActivityPageInfo = {
  endCursor: null,
  hasNextPage: false,
};

type ActivityRequestPolicy = "network-only";

/** Loads the cursor-backed workspace activity connection. */
export const useWorkspaceActivity = (args: {
  workspaceId: string | null;
  filters: WorkspaceActivityFilters;
  enabled?: boolean | undefined;
  initialRequestPolicy?: ActivityRequestPolicy | undefined;
  pageSize?: number | undefined;
}) => {
  const {
    workspaceId,
    filters,
    enabled = true,
    initialRequestPolicy,
    pageSize = 25,
  } = args;
  const client = useClient();
  const [rows, setRows] = useState<WorkspaceActivityNode[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [pageInfo, setPageInfo] = useState<ActivityPageInfo>(EMPTY_PAGE_INFO);
  const [error, setError] = useState<unknown>(null);
  const [fetching, setFetching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestIdRef = useRef(0);
  const pageInfoRef = useRef(pageInfo);
  const fetchingRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  pageInfoRef.current = pageInfo;
  fetchingRef.current = fetching;
  loadingMoreRef.current = loadingMore;

  const canRun = Boolean(enabled && workspaceId);
  const requestKey = useMemo(
    () =>
      JSON.stringify({
        workspaceId,
        pageSize,
        search: serializeWorkspaceActivitySearch(filters),
      }),
    [filters, pageSize, workspaceId],
  );

  const run = useCallback(
    async (
      mode: "initial" | "more",
      requestPolicy?: ActivityRequestPolicy | undefined,
    ) => {
      if (!canRun || !workspaceId) return;
      if (
        mode === "more" &&
        (fetchingRef.current ||
          loadingMoreRef.current ||
          !pageInfoRef.current.hasNextPage)
      ) {
        return;
      }
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      const abortController = new AbortController();
      if (mode === "initial") abortControllerRef.current?.abort();
      abortControllerRef.current = abortController;
      if (mode === "initial") {
        setRows([]);
        setTotalCount(null);
        setPageInfo(EMPTY_PAGE_INFO);
        setFetching(true);
      } else {
        setLoadingMore(true);
      }
      setError(null);

      try {
        const result = await client
          .query(
            WorkspaceActivityQuery,
            buildWorkspaceActivityVariables({
              workspaceId,
              filters,
              first: pageSize,
              after: mode === "more" ? pageInfoRef.current.endCursor : null,
            }),
            {
              ...(requestPolicy ? { requestPolicy } : {}),
              fetchOptions: {
                credentials: "include",
                signal: abortController.signal,
              },
            },
          )
          .toPromise();
        if (requestId !== requestIdRef.current) return;
        if (result.error) throw result.error;
        const connection = result.data?.workspaceActivity;
        const nextRows = connection?.edges.map((edge) => edge.node) ?? [];
        setRows((current) =>
          mode === "more"
            ? appendActivityPageRows(current, nextRows)
            : nextRows,
        );
        // totalCount is first-page-only (the API skips COUNT on cursor pages),
        // so keep the initial count when loading more rather than clearing it.
        if (mode !== "more") {
          setTotalCount(connection?.totalCount ?? null);
        }
        setPageInfo({
          endCursor: connection?.pageInfo.endCursor ?? null,
          hasNextPage: connection?.pageInfo.hasNextPage ?? false,
        });
      } catch (caught) {
        if (isAbortError(caught)) return;
        if (requestId === requestIdRef.current) setError(caught);
      } finally {
        if (abortControllerRef.current === abortController) {
          abortControllerRef.current = null;
        }
        if (requestId === requestIdRef.current) {
          setFetching(false);
          setLoadingMore(false);
        }
      }
    },
    [canRun, client, filters, pageSize, workspaceId],
  );

  useEffect(() => {
    if (!canRun) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setRows([]);
      setTotalCount(null);
      setPageInfo(EMPTY_PAGE_INFO);
      setError(null);
      setFetching(false);
      setLoadingMore(false);
      return;
    }
    void run("initial", initialRequestPolicy);
  }, [canRun, initialRequestPolicy, requestKey, run]);

  return {
    rows,
    totalCount,
    error,
    fetching,
    loadingMore,
    hasNextPage: pageInfo.hasNextPage,
    refetch: () => run("initial", "network-only"),
    loadMore: () => run("more", "network-only"),
  };
};

const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException
    ? error.name === "AbortError"
    : error instanceof Error && error.name === "AbortError";
