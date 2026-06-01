import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useClient } from "urql";
import { EventAttendeesQuery } from "@/graphql/queries/event-attendees";
import type { ResultOf, VariablesOf } from "@/lib/graphql";

export type AttendeeListRow = NonNullable<
  ResultOf<typeof EventAttendeesQuery>["event"]
>["attendees"]["edges"][number]["node"];

export type AttendeeGroupCount = NonNullable<
  ResultOf<typeof EventAttendeesQuery>["event"]
>["attendees"]["groupCounts"][number];

export type AttendeesListFilter = VariablesOf<
  typeof EventAttendeesQuery
>["filter"];

type EventAttendeesVariables = VariablesOf<typeof EventAttendeesQuery>;

type ListPageInfo = {
  endCursor: string | null;
  hasNextPage: boolean;
};

const EMPTY_PAGE_INFO: ListPageInfo = { endCursor: null, hasNextPage: false };
const DEFAULT_PAGE_SIZE = 50;

type UseAttendeesListArgs = {
  /** Canonical event UUID (from EventProvider/route context, never the slug). */
  eventId: string | null;
  filter?: AttendeesListFilter | undefined;
  pageSize?: number | undefined;
  /** Assigned-item chips require item.view or item.assign on the backend. */
  includeAssignedItems?: boolean | undefined;
  /** Task 10 pauses when the viewer lacks `attendee.view`. */
  pause?: boolean | undefined;
};

/**
 * Owns the attendee list's cursor-paginated load-more and row accumulation so
 * the DataTable stays data-source agnostic. Re-fetches page one whenever the
 * event or filter changes; `loadMore` appends the next page via the connection
 * `pageInfo.endCursor`. `groupCounts` are the server's facet counts for the
 * active non-status filter state (not derived from loaded rows).
 */
export const useAttendeesList = (args: UseAttendeesListArgs) => {
  const {
    eventId,
    includeAssignedItems = false,
    pageSize = DEFAULT_PAGE_SIZE,
  } = args;
  const filter = args.filter ?? null;
  const paused = args.pause === true;
  const client = useClient();

  const [rows, setRows] = useState<AttendeeListRow[]>([]);
  const [groupCounts, setGroupCounts] = useState<AttendeeGroupCount[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [pageInfo, setPageInfo] = useState<ListPageInfo>(EMPTY_PAGE_INFO);
  const [error, setError] = useState<unknown>(null);
  const [fetching, setFetching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestIdRef = useRef(0);
  const pageInfoRef = useRef(pageInfo);

  pageInfoRef.current = pageInfo;

  const enabled = Boolean(eventId) && !paused;
  const requestKey = useMemo(
    () => JSON.stringify({ eventId, pageSize, filter, includeAssignedItems }),
    [eventId, filter, includeAssignedItems, pageSize],
  );

  const run = useCallback(
    async (mode: "initial" | "more") => {
      if (!enabled || !eventId) return;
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
            EventAttendeesQuery,
            buildEventAttendeesVariables({
              eventId,
              filter,
              first: pageSize,
              after: mode === "more" ? pageInfoRef.current.endCursor : null,
              includeAssignedItems,
            }),
            { requestPolicy: "network-only" },
          )
          .toPromise();
        if (requestId !== requestIdRef.current) return;
        if (result.error) throw result.error;
        const page = readAttendeesPage(result.data);
        setRows((current) =>
          mode === "more" ? appendRows(current, page.rows) : page.rows,
        );
        setGroupCounts(page.groupCounts);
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
    [client, enabled, eventId, filter, includeAssignedItems, pageSize],
  );

  useEffect(() => {
    if (!enabled) {
      setRows([]);
      setGroupCounts([]);
      setTotalCount(null);
      setPageInfo(EMPTY_PAGE_INFO);
      setError(null);
      setFetching(false);
      setLoadingMore(false);
      return;
    }
    void run("initial");
    // requestKey captures eventId/filter/pageSize; run is stable for those.
  }, [enabled, requestKey, run]);

  return {
    rows,
    groupCounts,
    totalCount,
    error,
    fetching,
    loadingMore,
    hasNextPage: pageInfo.hasNextPage,
    refetch: () => run("initial"),
    loadMore: () => run("more"),
  };
};

export const buildEventAttendeesVariables = ({
  eventId,
  filter,
  first,
  after,
  includeAssignedItems,
}: {
  eventId: string;
  filter: AttendeesListFilter | null | undefined;
  first: number;
  after: string | null;
  includeAssignedItems: boolean;
}): EventAttendeesVariables => ({
  eventId,
  filter: filter ?? null,
  first,
  after,
  includeAssignedItems,
});

const appendRows = (
  current: AttendeeListRow[],
  incoming: AttendeeListRow[],
): AttendeeListRow[] => {
  const seen = new Set(current.map((row) => row.id));
  return [...current, ...incoming.filter((row) => !seen.has(row.id))];
};

const readAttendeesPage = (
  data: ResultOf<typeof EventAttendeesQuery> | undefined,
) => {
  const connection = data?.event?.attendees;
  return {
    rows: connection?.edges.map((edge) => edge.node) ?? [],
    groupCounts: connection?.groupCounts ?? [],
    totalCount: connection?.totalCount ?? null,
    pageInfo: {
      endCursor: connection?.pageInfo.endCursor ?? null,
      hasNextPage: connection?.pageInfo.hasNextPage ?? false,
    },
  };
};
