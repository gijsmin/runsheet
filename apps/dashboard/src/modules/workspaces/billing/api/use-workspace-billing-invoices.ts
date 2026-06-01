import { useCallback, useEffect, useReducer } from "react";
import { useQuery } from "urql";
import { WorkspaceBillingInvoicesQuery } from "@/graphql/queries/workspace-billing-invoices";
import { extractAppError } from "@/lib/app-error";
import type { ResultOf } from "@/lib/graphql";
import {
  emptyInvoicePaginationState,
  type InvoicePage,
  type InvoicePaginationState,
  mergeInvoicePage,
  resetForWorkspace,
} from "@/modules/workspaces/billing/lib/invoice-pagination-state";

export type InvoiceRecord = ResultOf<
  typeof WorkspaceBillingInvoicesQuery
>["workspaceBillingInvoices"]["edges"][number]["node"];

type InvoiceState = InvoicePaginationState<InvoiceRecord>;
type InvoicePageOfRecords = InvoicePage<InvoiceRecord>;

const DEFAULT_PAGE_SIZE = 10;

type Action =
  | { type: "reset"; workspaceId: string }
  | { type: "merge"; page: InvoicePageOfRecords };

const reducer = (state: InvoiceState, action: Action): InvoiceState => {
  switch (action.type) {
    case "reset":
      return resetForWorkspace(state, action.workspaceId);
    case "merge":
      return mergeInvoicePage(state, action.page);
  }
};

type Options = {
  pageSize?: number;
  /** Skip the initial query (e.g. when the viewer lacks view_invoices). */
  paused?: boolean;
};

export const useWorkspaceBillingInvoices = (
  workspaceId: string,
  options: Options = {},
) => {
  const pageSize = options.pageSize ?? DEFAULT_PAGE_SIZE;
  const [state, dispatch] = useReducer(
    reducer,
    emptyInvoicePaginationState<InvoiceRecord>(),
  );

  useEffect(() => {
    if (workspaceId.length === 0) return;
    dispatch({ type: "reset", workspaceId });
  }, [workspaceId]);

  const [{ data, error, fetching }, executeQuery] = useQuery({
    query: WorkspaceBillingInvoicesQuery,
    variables: { workspaceId, first: pageSize, after: state.endCursor },
    pause:
      options.paused === true ||
      workspaceId.length === 0 ||
      state.workspaceId !== workspaceId,
  });

  useEffect(() => {
    if (!data?.workspaceBillingInvoices) return;
    if (state.workspaceId !== workspaceId) return;
    dispatch({
      type: "merge",
      page: {
        edges: data.workspaceBillingInvoices.edges,
        endCursor: data.workspaceBillingInvoices.pageInfo.endCursor,
        hasNextPage: data.workspaceBillingInvoices.pageInfo.hasNextPage,
      },
    });
  }, [data, workspaceId, state.workspaceId]);

  const loadMore = useCallback(() => {
    if (fetching) return;
    if (!state.hasNextPage) return;
    executeQuery({ requestPolicy: "network-only" });
  }, [executeQuery, fetching, state.hasNextPage]);

  const refetch = useCallback(() => {
    dispatch({ type: "reset", workspaceId });
    executeQuery({ requestPolicy: "network-only" });
  }, [executeQuery, workspaceId]);

  return {
    invoices: state.edges.map((edge) => edge.node),
    error: extractAppError(error),
    fetching,
    hasNextPage: state.hasNextPage,
    loadMore,
    refetch,
  };
};
