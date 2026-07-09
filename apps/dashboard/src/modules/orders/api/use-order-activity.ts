import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useClient } from "urql";
import { WorkspaceActivityQuery } from "@/graphql/queries/workspace-activity";
import type { ResultOf } from "@/lib/graphql";

export type OrderActivityNode = NonNullable<
  ResultOf<
    typeof WorkspaceActivityQuery
  >["workspaceActivity"]["edges"][number]["node"]
>;

/**
 * Order-targeted activity strings registered by spec 0032 — the server-side
 * `types` filter narrows the workspace feed to order events before the
 * client-side targetId filter scopes it to this order.
 */
const ORDER_ACTIVITY_TYPES = [
  "order.created",
  "order.updated",
  "order.deleted",
  "order.invite_sent",
  "order.access_key_regenerated",
  "order.portal_revoked",
  "order.portal_link_copied",
  "order.approved",
  "order.declined",
  "order.changes_requested",
  "order.reopened",
  "order.closed",
  "order.deadline_changed",
  "order.approval_mode_changed",
  "order.attendee_allocation_changed",
  "order.item_allocation_changed",
];

const PAGE_SIZE = 50;

type ActivityPageInfo = { endCursor: string | null; hasNextPage: boolean };
const EMPTY_PAGE_INFO: ActivityPageInfo = {
  endCursor: null,
  hasNextPage: false,
};

/**
 * Loads the order's activity via the workspace feed filtered to order event
 * types server-side and to this order's targetId client-side.
 *
 * ponytail: no order-scoped activity query exists in the API (unlike
 * `attendeeActivity`/`partnerActivity`), so this rides `workspaceActivity` —
 * which additionally requires workspace-level `activity.view`. Add an
 * `orderActivity(orderId)` resolver gated by `order.activity.view` to lift
 * both the permission mismatch and the cross-order page scanning.
 */
export const useOrderActivity = ({
  workspaceId,
  orderId,
  pause,
}: {
  workspaceId: string;
  orderId: string;
  pause?: boolean | undefined;
}) => {
  const client = useClient();
  const [rows, setRows] = useState<OrderActivityNode[]>([]);
  const [pageInfo, setPageInfo] = useState<ActivityPageInfo>(EMPTY_PAGE_INFO);
  const [error, setError] = useState<unknown>(null);
  const [fetching, setFetching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestIdRef = useRef(0);
  const pageInfoRef = useRef(pageInfo);
  pageInfoRef.current = pageInfo;

  const enabled = pause !== true;

  const run = useCallback(
    async (mode: "initial" | "more") => {
      if (!enabled) return;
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
            WorkspaceActivityQuery,
            {
              workspaceId,
              filter: { types: ORDER_ACTIVITY_TYPES, includeEventScoped: true },
              first: PAGE_SIZE,
              after: mode === "more" ? pageInfoRef.current.endCursor : null,
            },
            { requestPolicy: "network-only" },
          )
          .toPromise();
        if (requestId !== requestIdRef.current) return;
        if (result.error) throw result.error;
        const connection = result.data?.workspaceActivity;
        const pageRows = connection?.edges.map((edge) => edge.node) ?? [];
        setRows((current) =>
          mode === "more"
            ? [
                ...current,
                ...pageRows.filter(
                  (row) => !current.some((existing) => existing.id === row.id),
                ),
              ]
            : pageRows,
        );
        setPageInfo({
          endCursor: connection?.pageInfo.endCursor ?? null,
          hasNextPage: connection?.pageInfo.hasNextPage ?? false,
        });
      } catch (caught) {
        if (requestId === requestIdRef.current) setError(caught);
      } finally {
        if (requestId === requestIdRef.current) {
          setFetching(false);
          setLoadingMore(false);
        }
      }
    },
    [client, enabled, workspaceId],
  );

  useEffect(() => {
    if (!enabled) {
      setRows([]);
      setPageInfo(EMPTY_PAGE_INFO);
      setError(null);
      setFetching(false);
      setLoadingMore(false);
      return;
    }
    void run("initial");
  }, [enabled, run]);

  const orderRows = useMemo(
    () => rows.filter((row) => row.targetId === orderId),
    [rows, orderId],
  );

  return {
    rows: orderRows,
    error,
    fetching,
    loadingMore,
    hasNextPage: pageInfo.hasNextPage,
    loadMore: () => run("more"),
    refetch: () => run("initial"),
  };
};
