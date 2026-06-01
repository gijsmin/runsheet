import { useCallback, useEffect, useRef, useState } from "react";
import { useClient } from "urql";
import { RoleAssignedMembersQuery } from "@/graphql/queries/role-assigned-members";
import type { ResultOf } from "@/lib/graphql";

type AssignedMembersResult = ResultOf<typeof RoleAssignedMembersQuery>;
type AssignedMembersConnection = NonNullable<
  AssignedMembersResult["role"]
>["assignedMembers"];
export type RoleAssignedMemberEdge = AssignedMembersConnection["edges"][number];

type PageInfo = AssignedMembersConnection["pageInfo"];

const EMPTY_PAGE_INFO: PageInfo = { hasNextPage: false, endCursor: null };
type RequestPolicy = "network-only";

/** Cursor-loads active workspace members assigned to a workspace-scope role. */
export const useRoleAssignedMembers = (
  workspaceId: string | null,
  roleId: string | null,
  pageSize = 25,
) => {
  const client = useClient();
  const [edges, setEdges] = useState<RoleAssignedMemberEdge[]>([]);
  const [pageInfo, setPageInfo] = useState(EMPTY_PAGE_INFO);
  const [totalCount, setTotalCount] = useState(0);
  const [fetching, setFetching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const requestIdRef = useRef(0);

  const loadPage = useCallback(
    async (
      after: string | null,
      mode: "initial" | "more",
      requestPolicy?: RequestPolicy | undefined,
    ) => {
      if (!workspaceId || !roleId) return;
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      if (mode === "initial") setFetching(true);
      else setLoadingMore(true);
      setError(null);

      try {
        const result = await client
          .query(
            RoleAssignedMembersQuery,
            { workspaceId, roleId, first: pageSize, after },
            requestPolicy ? { requestPolicy } : undefined,
          )
          .toPromise();
        if (requestId !== requestIdRef.current) return;
        if (result.error) throw result.error;
        const connection = result.data?.role?.assignedMembers ?? null;
        if (!connection) {
          setEdges([]);
          setPageInfo(EMPTY_PAGE_INFO);
          setTotalCount(0);
          return;
        }
        setEdges((current) =>
          mode === "more"
            ? [...current, ...connection.edges]
            : connection.edges,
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
    [client, pageSize, roleId, workspaceId],
  );

  useEffect(() => {
    requestIdRef.current += 1;
    setEdges([]);
    setPageInfo(EMPTY_PAGE_INFO);
    setTotalCount(0);
    setFetching(false);
    setLoadingMore(false);
    setError(null);
    if (!workspaceId || !roleId) return;
    void loadPage(null, "initial");
  }, [loadPage, roleId, workspaceId]);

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
