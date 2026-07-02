import { useCallback, useEffect, useRef, useState } from "react";
import type { AnyVariables } from "urql";
import { useClient } from "urql";
import type { TadaDocumentNode } from "@/lib/graphql";

type PageInfo = { hasNextPage: boolean; endCursor: string | null };

const EMPTY_PAGE_INFO: PageInfo = { hasNextPage: false, endCursor: null };
type RequestPolicy = "network-only";

type Connection<TEdge> = {
  edges: readonly TEdge[];
  pageInfo: PageInfo;
  totalCount: number;
};

/**
 * Shared cursor-pagination loop for `role.*` assigned-* connections: edges are
 * kept as-is (no dedupe), `loadMore` appends the next page via `pageInfo.endCursor`,
 * and stale responses are dropped by request id. `initial` uses the default request
 * policy; `loadMore`/`refetch` force `network-only`. Callers pass the typed query,
 * its variables (minus `first`/`after`), and a `selectConnection` accessor so edges
 * stay exactly typed per query.
 */
export const useCursorConnection = <
  TEdge,
  TData,
  TVariables extends AnyVariables,
>(options: {
  query: TadaDocumentNode<
    TData,
    TVariables & { first?: number | null; after?: string | null }
  >;
  variables: TVariables | null;
  pageSize: number;
  selectConnection: (data: TData | undefined) => Connection<TEdge> | null;
}) => {
  const { query, variables, pageSize, selectConnection } = options;
  const client = useClient();
  const [edges, setEdges] = useState<TEdge[]>([]);
  const [pageInfo, setPageInfo] = useState(EMPTY_PAGE_INFO);
  const [totalCount, setTotalCount] = useState(0);
  const [fetching, setFetching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const requestIdRef = useRef(0);
  // `query` and `selectConnection` are pure/stable-intent but arrive as fresh
  // identities each render; hold them in refs so they don't churn `loadPage`
  // and re-trigger the reset effect (only `variables`/`pageSize` should).
  const queryRef = useRef(query);
  const selectConnectionRef = useRef(selectConnection);
  queryRef.current = query;
  selectConnectionRef.current = selectConnection;

  const loadPage = useCallback(
    async (
      after: string | null,
      mode: "initial" | "more",
      requestPolicy?: RequestPolicy | undefined,
    ) => {
      if (!variables) return;
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      if (mode === "initial") setFetching(true);
      else setLoadingMore(true);
      setError(null);

      try {
        const result = await client
          .query(
            queryRef.current,
            { ...variables, first: pageSize, after },
            requestPolicy ? { requestPolicy } : undefined,
          )
          .toPromise();
        if (requestId !== requestIdRef.current) return;
        if (result.error) throw result.error;
        const connection = selectConnectionRef.current(result.data);
        if (!connection) {
          setEdges([]);
          setPageInfo(EMPTY_PAGE_INFO);
          setTotalCount(0);
          return;
        }
        const nextEdges = connection.edges;
        setEdges((current) =>
          mode === "more" ? [...current, ...nextEdges] : [...nextEdges],
        );
        setPageInfo(connection.pageInfo);
        setTotalCount(connection.totalCount);
      } catch (caught) {
        if (requestId !== requestIdRef.current) return;
        setError(caught);
      } finally {
        if (requestId === requestIdRef.current) {
          if (mode === "initial") setFetching(false);
          else setLoadingMore(false);
        }
      }
    },
    // `variables` is passed as an already-memoized object by callers.
    [client, pageSize, variables],
  );

  useEffect(() => {
    requestIdRef.current += 1;
    setEdges([]);
    setPageInfo(EMPTY_PAGE_INFO);
    setTotalCount(0);
    setFetching(false);
    setLoadingMore(false);
    setError(null);
    if (!variables) return;
    void loadPage(null, "initial");
  }, [loadPage, variables]);

  return {
    edges,
    totalCount,
    pageInfo,
    fetching,
    loadingMore,
    error,
    loadMore: () => loadPage(pageInfo.endCursor, "more", "network-only"),
    refetch: () => loadPage(null, "initial", "network-only"),
  };
};
