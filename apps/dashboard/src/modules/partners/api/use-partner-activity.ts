import { useCallback, useEffect, useRef, useState } from "react";
import { useClient } from "urql";
import { PartnerActivityQuery } from "@/graphql/queries/partner-activity";
import type { ResultOf } from "@/lib/graphql";

export type PartnerActivityNode = ResultOf<
  typeof PartnerActivityQuery
>["partnerActivity"]["edges"][number]["node"];

type ActivityPageInfo = {
  endCursor: string | null;
  hasNextPage: boolean;
};

const EMPTY_PAGE_INFO: ActivityPageInfo = {
  endCursor: null,
  hasNextPage: false,
};
const DEFAULT_PAGE_SIZE = 25;

/**
 * Loads the cursor-backed activity connection for the selected partner (Activity
 * tab). Mirrors the attendee/workspace-member activity hooks: row accumulation
 * lives in local state, `loadMore` appends via `pageInfo.endCursor`, and every
 * fetch uses `network-only` so the feed reflects fresh mutations. Pauses when no
 * partner is selected or the viewer lacks `partner.view` /
 * `partner.activity.view` (caller passes the combined `pause`).
 */
export const usePartnerActivity = ({
  partnerId,
  pageSize = DEFAULT_PAGE_SIZE,
  pause,
}: {
  partnerId: string | null;
  pageSize?: number | undefined;
  pause?: boolean | undefined;
}) => {
  const client = useClient();
  const [rows, setRows] = useState<PartnerActivityNode[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [pageInfo, setPageInfo] = useState<ActivityPageInfo>(EMPTY_PAGE_INFO);
  const [error, setError] = useState<unknown>(null);
  const [fetching, setFetching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestIdRef = useRef(0);
  const pageInfoRef = useRef(pageInfo);

  pageInfoRef.current = pageInfo;

  const enabled = Boolean(partnerId) && pause !== true;

  const run = useCallback(
    async (mode: "initial" | "more") => {
      if (!enabled || !partnerId) return;
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      if (mode === "initial") {
        setFetching(true);
      } else {
        if (!pageInfoRef.current.hasNextPage) return;
        setLoadingMore(true);
      }
      setError(null);

      try {
        const result = await client
          .query(
            PartnerActivityQuery,
            {
              partnerId,
              first: pageSize,
              after: mode === "more" ? pageInfoRef.current.endCursor : null,
            },
            { requestPolicy: "network-only" },
          )
          .toPromise();
        if (requestId !== requestIdRef.current) return;
        if (result.error) throw result.error;
        const page = readActivityPage(result.data);
        setRows((current) =>
          mode === "more" ? appendRows(current, page.rows) : page.rows,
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
    [client, enabled, pageSize, partnerId],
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
  }, [enabled, run]);

  return {
    rows,
    totalCount,
    error,
    fetching,
    loadingMore,
    hasNextPage: pageInfo.hasNextPage,
    refetch: () => run("initial"),
    loadMore: () => run("more"),
  };
};

const appendRows = (
  current: PartnerActivityNode[],
  incoming: PartnerActivityNode[],
): PartnerActivityNode[] => {
  const seen = new Set(current.map((row) => row.id));
  return [...current, ...incoming.filter((row) => !seen.has(row.id))];
};

const readActivityPage = (
  data: ResultOf<typeof PartnerActivityQuery> | undefined,
) => {
  const connection = data?.partnerActivity;
  return {
    rows: connection?.edges.map((edge) => edge.node) ?? [],
    totalCount: connection?.totalCount ?? null,
    pageInfo: {
      endCursor: connection?.pageInfo.endCursor ?? null,
      hasNextPage: connection?.pageInfo.hasNextPage ?? false,
    },
  };
};
