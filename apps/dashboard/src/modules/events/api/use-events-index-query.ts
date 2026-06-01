import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useClient } from "urql";
import type { EventListItemFragment } from "@/graphql/fragments/event-list-item";
import { EventsIndexQuery } from "@/graphql/queries/events";
import type { FragmentOf, ResultOf } from "@/lib/graphql";
import {
  appendEventListRows,
  createEventListRequestKey,
} from "@/modules/events/lib/event-list-pages";
import {
  buildEventsVariables,
  EVENT_LIST_PAGE_SIZE,
  type EventListSearch,
} from "@/modules/events/lib/event-list-search";

export type EventsIndexEvent = FragmentOf<typeof EventListItemFragment>;

type EventsPageInfo = {
  endCursor: string | null;
  hasNextPage: boolean;
};

type EventsIndexPage = {
  rows: EventsIndexEvent[];
  totalCount: number | null;
  pageInfo: EventsPageInfo;
};

type RequestMode = "initial" | "more";

type UseEventsIndexQueryOptions = {
  workspaceSlug: string;
  search: EventListSearch;
  pageSize?: number | undefined;
  enabled?: boolean | undefined;
  initialRequestPolicy?: "network-only";
};

const EMPTY_PAGE_INFO: EventsPageInfo = {
  endCursor: null,
  hasNextPage: false,
};

/** Loads the cursor-backed Events index query for the Events module. */
export const useEventsIndexQuery = ({
  workspaceSlug,
  search,
  pageSize = EVENT_LIST_PAGE_SIZE,
  enabled = true,
  initialRequestPolicy,
}: UseEventsIndexQueryOptions) => {
  const client = useClient();
  const [rows, setRows] = useState<EventsIndexEvent[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [pageInfo, setPageInfo] = useState<EventsPageInfo>(EMPTY_PAGE_INFO);
  const [error, setError] = useState<unknown>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const workspaceSlugRef = useRef(workspaceSlug);
  const searchRef = useRef(search);
  const pageInfoRef = useRef(pageInfo);
  const isInitialLoadingRef = useRef(isInitialLoading);
  const isLoadingMoreRef = useRef(isLoadingMore);
  const requestKey = useMemo(
    () => createEventListRequestKey(workspaceSlug, search),
    [search, workspaceSlug],
  );

  workspaceSlugRef.current = workspaceSlug;
  searchRef.current = search;
  pageInfoRef.current = pageInfo;
  isInitialLoadingRef.current = isInitialLoading;
  isLoadingMoreRef.current = isLoadingMore;

  const reset = useCallback(() => {
    requestIdRef.current += 1;
    abortRef.current?.abort();
    setRows([]);
    setTotalCount(null);
    setPageInfo(EMPTY_PAGE_INFO);
    setError(null);
    setIsInitialLoading(false);
    setIsLoadingMore(false);
  }, []);

  const runRequest = useCallback(
    async ({
      mode,
      cursor,
      requestPolicy,
    }: {
      mode: RequestMode;
      cursor: string | null;
      requestPolicy?: "network-only" | undefined;
    }) => {
      if (!enabled || workspaceSlugRef.current.length === 0) return;

      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (mode === "initial") {
        setRows([]);
        setTotalCount(null);
        setPageInfo(EMPTY_PAGE_INFO);
        setIsInitialLoading(true);
      } else {
        setIsLoadingMore(true);
      }
      setError(null);

      try {
        const result = await client
          .query(
            EventsIndexQuery,
            buildEventsVariables(workspaceSlugRef.current, searchRef.current, {
              first: pageSize,
              after: cursor,
            }),
            {
              ...(requestPolicy ? { requestPolicy } : {}),
              fetchOptions: {
                credentials: "include",
                signal: controller.signal,
              },
            },
          )
          .toPromise();

        if (requestId !== requestIdRef.current || controller.signal.aborted) {
          return;
        }
        if (result.error) throw result.error;

        const page = readEventsIndexPage(result.data);
        setRows((currentRows) =>
          mode === "more"
            ? appendEventListRows(currentRows, page.rows, (event) => event.id)
            : page.rows,
        );
        setTotalCount(page.totalCount);
        setPageInfo(page.pageInfo);
      } catch (caught) {
        if (requestId !== requestIdRef.current || controller.signal.aborted) {
          return;
        }
        setError(caught);
      } finally {
        if (requestId === requestIdRef.current && !controller.signal.aborted) {
          if (mode === "initial") setIsInitialLoading(false);
          else setIsLoadingMore(false);
        }
      }
    },
    [client, enabled, pageSize],
  );

  const loadMore = useCallback(async () => {
    if (
      !enabled ||
      !pageInfoRef.current.hasNextPage ||
      isInitialLoadingRef.current ||
      isLoadingMoreRef.current
    ) {
      return;
    }

    await runRequest({
      mode: "more",
      cursor: pageInfoRef.current.endCursor,
      requestPolicy: "network-only",
    });
  }, [enabled, runRequest]);

  const refetch = useCallback(
    async () =>
      runRequest({
        mode: "initial",
        cursor: null,
        requestPolicy: "network-only",
      }),
    [runRequest],
  );

  useEffect(() => {
    if (!enabled || workspaceSlug.length === 0) {
      reset();
      return;
    }

    void runRequest({
      mode: "initial",
      cursor: null,
      ...(initialRequestPolicy ? { requestPolicy: initialRequestPolicy } : {}),
    });

    return () => {
      abortRef.current?.abort();
    };
  }, [
    enabled,
    initialRequestPolicy,
    requestKey,
    reset,
    runRequest,
    workspaceSlug.length,
  ]);

  return {
    rows,
    totalCount,
    error,
    isInitialLoading,
    isLoadingMore,
    hasNextPage: pageInfo.hasNextPage,
    loadMore,
    refetch,
  };
};

const readEventsIndexPage = (
  data: ResultOf<typeof EventsIndexQuery> | undefined,
): EventsIndexPage => {
  const connection = data?.events;
  return {
    rows: connection?.edges.map((edge) => edge.node) ?? [],
    totalCount: connection?.totalCount ?? null,
    pageInfo: {
      endCursor: connection?.pageInfo.endCursor ?? null,
      hasNextPage: connection?.pageInfo.hasNextPage ?? false,
    },
  };
};
