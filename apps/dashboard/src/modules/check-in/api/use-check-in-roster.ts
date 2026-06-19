import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useClient } from "urql";
import { CheckInRosterQuery } from "@/graphql/queries/check-in-roster";
import type { ResultOf, VariablesOf } from "@/lib/graphql";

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
  endCursorRef.current = endCursor;

  const enabled = Boolean(eventId) && !pause;
  const requestKey = useMemo(
    () => JSON.stringify({ eventId, pageSize, filter }),
    [eventId, filter, pageSize],
  );

  const run = useCallback(
    async (mode: "initial" | "more") => {
      if (!enabled || !eventId) return;
      if (mode === "more" && !endCursorRef.current) return;
      const requestId = (requestIdRef.current += 1);
      mode === "more" ? setLoadingMore(true) : setFetching(true);
      setError(null);
      try {
        const result = await client
          .query(
            CheckInRosterQuery,
            {
              eventId,
              filter: filter ?? null,
              first: pageSize,
              after: mode === "more" ? endCursorRef.current : null,
            },
            { requestPolicy: "network-only" },
          )
          .toPromise();
        if (requestId !== requestIdRef.current) return;
        if (result.error) throw result.error;
        const connection = result.data?.event?.checkInRoster;
        const page = connection?.edges ?? [];
        setEdges((current) =>
          mode === "more" ? appendEdges(current, page) : page,
        );
        setFacets(connection?.facets ?? EMPTY_FACETS);
        setTotalCount(connection?.totalCount ?? 0);
        setHasNextPage(connection?.pageInfo.hasNextPage ?? false);
        setEndCursor(connection?.pageInfo.endCursor ?? null);
      } catch (caught) {
        if (requestId === requestIdRef.current) setError(caught);
      } finally {
        if (requestId === requestIdRef.current) {
          setFetching(false);
          setLoadingMore(false);
        }
      }
    },
    [client, enabled, eventId, filter, pageSize],
  );

  useEffect(() => {
    if (!enabled) {
      setEdges([]);
      setFacets(EMPTY_FACETS);
      setTotalCount(0);
      setHasNextPage(false);
      setEndCursor(null);
      return;
    }
    void run("initial");
    // requestKey captures eventId/filter/pageSize; run is stable for those.
    // biome-ignore lint/correctness/useExhaustiveDependencies: keyed by requestKey
  }, [enabled, requestKey]);

  return {
    edges,
    facets,
    totalCount,
    error,
    fetching,
    loadingMore,
    hasNextPage,
    refetch: () => run("initial"),
    loadMore: () => run("more"),
  };
};

const appendEdges = (
  current: CheckInRosterEdge[],
  incoming: CheckInRosterEdge[],
): CheckInRosterEdge[] => {
  const seen = new Set(current.map((edge) => edge.node.id));
  return [...current, ...incoming.filter((edge) => !seen.has(edge.node.id))];
};
