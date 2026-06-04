import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useClient } from "urql";
import { AttendeeActivityQuery } from "@/graphql/queries/attendee-activity";
import type { ResultOf } from "@/lib/graphql";
import { groupAssignedItemActivity } from "@/modules/attendees/lib/group-assigned-item-activity";

export type AttendeeActivityNode = ResultOf<
  typeof AttendeeActivityQuery
>["attendeeActivity"]["edges"][number]["node"];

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
 * Loads the cursor-backed activity connection for the selected attendee
 * (Activity tab). Mirrors the workspace-member activity hook: row accumulation
 * lives in local state, `loadMore` appends via `pageInfo.endCursor`, and every
 * fetch uses `network-only` so the feed reflects fresh mutations. Pauses when no
 * attendee is selected or the viewer lacks `attendee.activity.view` (Task 10).
 */
export const useAttendeeActivity = ({
  attendeeId,
  pageSize = DEFAULT_PAGE_SIZE,
  pause,
}: {
  attendeeId: string | null;
  pageSize?: number | undefined;
  pause?: boolean | undefined;
}) => {
  const client = useClient();
  const [rows, setRows] = useState<AttendeeActivityNode[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [pageInfo, setPageInfo] = useState<ActivityPageInfo>(EMPTY_PAGE_INFO);
  const [error, setError] = useState<unknown>(null);
  const [fetching, setFetching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestIdRef = useRef(0);
  const pageInfoRef = useRef(pageInfo);

  pageInfoRef.current = pageInfo;

  const enabled = Boolean(attendeeId) && pause !== true;

  const run = useCallback(
    async (mode: "initial" | "more") => {
      if (!enabled || !attendeeId) return;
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
            AttendeeActivityQuery,
            {
              attendeeId,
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
    [attendeeId, client, enabled, pageSize],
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

  // Collapse the backend's per-unit rows into grouped rows on the full
  // accumulated list, so grouping survives "load more" page boundaries and both
  // the Activity tab and the Overview preview (which slices these rows) match.
  const groupedRows = useMemo(() => groupAssignedItemActivity(rows), [rows]);

  return {
    rows: groupedRows,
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
  current: AttendeeActivityNode[],
  incoming: AttendeeActivityNode[],
): AttendeeActivityNode[] => {
  const seen = new Set(current.map((row) => row.id));
  return [...current, ...incoming.filter((row) => !seen.has(row.id))];
};

const readActivityPage = (
  data: ResultOf<typeof AttendeeActivityQuery> | undefined,
) => {
  const connection = data?.attendeeActivity;
  return {
    rows: connection?.edges.map((edge) => edge.node) ?? [],
    totalCount: connection?.totalCount ?? null,
    pageInfo: {
      endCursor: connection?.pageInfo.endCursor ?? null,
      hasNextPage: connection?.pageInfo.hasNextPage ?? false,
    },
  };
};
