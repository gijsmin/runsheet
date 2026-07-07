import { useCallback, useEffect, useRef, useState } from "react";
import { useClient } from "urql";
import { CheckInRosterQuery } from "@/graphql/queries/check-in-roster";
import type { ResultOf, VariablesOf } from "@/lib/graphql";
import { dedupeRosterEdges } from "@/modules/check-in/lib/roster-edges";

type RosterConnection = NonNullable<
  ResultOf<typeof CheckInRosterQuery>["event"]
>["checkInRoster"];

export type CheckInRosterEdge = RosterConnection["edges"][number];
export type CheckInRosterFacets = RosterConnection["facets"];
export type CheckInRosterFilterInput = VariablesOf<
  typeof CheckInRosterQuery
>["filter"];

const DEFAULT_PAGE_SIZE = 50;
const EMPTY_FACETS: CheckInRosterFacets = {
  total: 0,
  checkedIn: 0,
  notCheckedIn: 0,
  issues: 0,
  attending: 0,
  notAttending: 0,
};

type UseCheckInRosterArgs = {
  /** Canonical event UUID (from EventProvider), never the slug. */
  eventId: string | null;
  filter: CheckInRosterFilterInput;
  pageSize?: number;
  pause?: boolean;
};

/**
 * Cursor-paginated check-in roster with infinite scroll. Re-fetches page one
 * whenever the event or filter changes and accumulates pages via `loadMore`.
 * Previously-loaded rows stay visible while the next request is in flight (rows
 * are only replaced on a successful page-one response), and stale responses are
 * dropped by request id so fast filter/search changes never tear the list.
 */
export const useCheckInRoster = ({
  eventId,
  filter,
  pageSize = DEFAULT_PAGE_SIZE,
  pause = false,
}: UseCheckInRosterArgs) => {
  const client = useClient();
  const [edges, setEdges] = useState<CheckInRosterEdge[]>([]);
  const [facets, setFacets] = useState<CheckInRosterFacets>(EMPTY_FACETS);
  const [totalCount, setTotalCount] = useState(0);
  const [endCursor, setEndCursor] = useState<string | null>(null);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [fetching, setFetching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestIdRef = useRef(0);
  const endCursorRef = useRef<string | null>(null);
  const loadingMoreRef = useRef(false);
  const loadedCountRef = useRef(0);
  endCursorRef.current = endCursor;
  loadedCountRef.current = edges.length;

  const enabled = Boolean(eventId) && !pause;

  const queryPage = useCallback(
    (id: string, after: string | null) =>
      client
        .query(
          CheckInRosterQuery,
          { eventId: id, filter: filter ?? null, first: pageSize, after },
          { requestPolicy: "network-only" },
        )
        .toPromise(),
    [client, filter, pageSize],
  );

  const applyConnection = useCallback(
    (connection: RosterConnection | undefined) => {
      setFacets(connection?.facets ?? EMPTY_FACETS);
      setTotalCount(connection?.totalCount ?? 0);
      setHasNextPage(connection?.pageInfo.hasNextPage ?? false);
      setEndCursor(connection?.pageInfo.endCursor ?? null);
    },
    [],
  );

  const run = useCallback(
    async (mode: "initial" | "more") => {
      if (!enabled || !eventId) return;
      if (mode === "more") {
        // Guard against the scroll sentinel firing a second page while one is
        // already in flight (a ref, since `run` is memoized and can't read state).
        if (!endCursorRef.current || loadingMoreRef.current) return;
        loadingMoreRef.current = true;
      }
      requestIdRef.current += 1;
      const requestId = requestIdRef.current;
      mode === "more" ? setLoadingMore(true) : setFetching(true);
      setError(null);
      try {
        const result = await queryPage(
          eventId,
          mode === "more" ? endCursorRef.current : null,
        );
        if (requestId !== requestIdRef.current) return;
        if (result.error) throw result.error;
        const connection = result.data?.event?.checkInRoster;
        const page = connection?.edges ?? [];
        setEdges((current) =>
          mode === "more"
            ? appendEdges(current, page)
            : dedupeRosterEdges(page),
        );
        applyConnection(connection);
      } catch (caught) {
        if (requestId === requestIdRef.current) setError(caught);
      } finally {
        if (mode === "more") loadingMoreRef.current = false;
        if (requestId === requestIdRef.current) {
          setFetching(false);
          setLoadingMore(false);
        }
      }
    },
    [applyConnection, enabled, eventId, queryPage],
  );

  useEffect(() => {
    if (!enabled) {
      setEdges([]);
      applyConnection(undefined);
      return;
    }
    void run("initial");
    // `run` is memoized on eventId/filter/pageSize (the latter two via
    // `queryPage`), so it re-fetches page one whenever the event or filters
    // change.
  }, [applyConnection, enabled, run]);

  // Re-fetch enough pages to cover the rows currently loaded, so a post-mutation
  // refresh keeps the operator's scroll depth instead of collapsing to page one.
  const refetch = useCallback(async () => {
    if (!enabled || !eventId) return;
    requestIdRef.current += 1;
    const requestId = requestIdRef.current;
    const targetCount = Math.max(pageSize, loadedCountRef.current);
    setFetching(true);
    setError(null);
    try {
      let collected: CheckInRosterEdge[] = [];
      let cursor: string | null = null;
      let connection: RosterConnection | undefined;
      do {
        const result = await queryPage(eventId, cursor);
        if (requestId !== requestIdRef.current) return;
        if (result.error) throw result.error;
        connection = result.data?.event?.checkInRoster;
        collected = appendEdges(collected, connection?.edges ?? []);
        cursor = connection?.pageInfo.endCursor ?? null;
      } while (
        cursor &&
        collected.length < targetCount &&
        (connection?.pageInfo.hasNextPage ?? false)
      );
      if (requestId !== requestIdRef.current) return;
      setEdges(collected);
      applyConnection(connection);
    } catch (caught) {
      if (requestId === requestIdRef.current) setError(caught);
    } finally {
      if (requestId === requestIdRef.current) setFetching(false);
    }
  }, [applyConnection, enabled, eventId, pageSize, queryPage]);
  const loadMore = useCallback(() => run("more"), [run]);

  return {
    edges,
    facets,
    totalCount,
    error,
    fetching,
    loadingMore,
    hasNextPage,
    refetch,
    loadMore,
  };
};

const appendEdges = (
  current: CheckInRosterEdge[],
  incoming: CheckInRosterEdge[],
): CheckInRosterEdge[] => dedupeRosterEdges([...current, ...incoming]);
