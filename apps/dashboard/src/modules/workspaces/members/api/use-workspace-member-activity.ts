import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useClient } from "urql";
import { WorkspaceMemberActivityQuery } from "@/graphql/queries/workspace-member-activity";
import type { ResultOf, VariablesOf } from "@/lib/graphql";

export type WorkspaceMemberActivityNode = NonNullable<
  ResultOf<typeof WorkspaceMemberActivityQuery>["workspaceMember"]
>["activity"]["edges"][number]["node"];

export type WorkspaceMemberActivityFilter = VariablesOf<
  typeof WorkspaceMemberActivityQuery
>["filter"];

type ActivityPageInfo = {
  endCursor: string | null;
  hasNextPage: boolean;
};

const EMPTY_PAGE_INFO: ActivityPageInfo = {
  endCursor: null,
  hasNextPage: false,
};

type ActivityRequestPolicy = "network-only";

/** Loads the cursor-backed activity connection for a selected active workspace member. */
export const useWorkspaceMemberActivity = (args: {
  workspaceId: string | null;
  workspaceMembershipId: string | null;
  pageSize?: number;
  filter?: WorkspaceMemberActivityFilter;
}) => {
  const { workspaceId, workspaceMembershipId, pageSize = 25 } = args;
  const filter = args.filter ?? null;
  const client = useClient();
  const [rows, setRows] = useState<WorkspaceMemberActivityNode[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [pageInfo, setPageInfo] = useState<ActivityPageInfo>(EMPTY_PAGE_INFO);
  const [error, setError] = useState<unknown>(null);
  const [fetching, setFetching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestIdRef = useRef(0);
  const pageInfoRef = useRef(pageInfo);

  pageInfoRef.current = pageInfo;

  const enabled = Boolean(workspaceId && workspaceMembershipId);
  const requestKey = useMemo(
    () =>
      JSON.stringify({
        workspaceId,
        workspaceMembershipId,
        pageSize,
        filter,
      }),
    [filter, pageSize, workspaceId, workspaceMembershipId],
  );

  const run = useCallback(
    async (
      mode: "initial" | "more",
      requestPolicy?: ActivityRequestPolicy | undefined,
    ) => {
      if (!enabled || !workspaceId || !workspaceMembershipId) return;
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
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
            WorkspaceMemberActivityQuery,
            {
              workspaceId,
              workspaceMembershipId,
              first: pageSize,
              after: mode === "more" ? pageInfoRef.current.endCursor : null,
              filter,
            },
            {
              ...(requestPolicy ? { requestPolicy } : {}),
              fetchOptions: { credentials: "include" },
            },
          )
          .toPromise();
        if (requestId !== requestIdRef.current) return;
        if (result.error) throw result.error;
        const page = readMemberActivityPage(result.data);
        setRows((current) =>
          mode === "more" ? appendActivityRows(current, page.rows) : page.rows,
        );
        setTotalCount(page.totalCount);
        setPageInfo(page.pageInfo);
      } catch (caught) {
        if (requestId === requestIdRef.current) setError(caught);
      } finally {
        if (requestId === requestIdRef.current) {
          setFetching(false);
          setLoadingMore(false);
        }
      }
    },
    [client, enabled, filter, pageSize, workspaceId, workspaceMembershipId],
  );

  useEffect(() => {
    if (!enabled) {
      setRows([]);
      setTotalCount(null);
      setPageInfo(EMPTY_PAGE_INFO);
      setError(null);
      setFetching(false);
      setLoadingMore(false);
      return;
    }
    void run("initial");
  }, [enabled, requestKey, run]);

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

const appendActivityRows = (
  current: WorkspaceMemberActivityNode[],
  incoming: WorkspaceMemberActivityNode[],
): WorkspaceMemberActivityNode[] => {
  const seen = new Set(current.map((row) => row.id));
  return [...current, ...incoming.filter((row) => !seen.has(row.id))];
};

const readMemberActivityPage = (
  data: ResultOf<typeof WorkspaceMemberActivityQuery> | undefined,
) => {
  const connection = data?.workspaceMember?.activity;
  return {
    rows: connection?.edges.map((edge) => edge.node) ?? [],
    totalCount: connection?.totalCount ?? null,
    pageInfo: {
      endCursor: connection?.pageInfo.endCursor ?? null,
      hasNextPage: connection?.pageInfo.hasNextPage ?? false,
    },
  };
};
