/**
 * Pure helpers for the invoice list's cursor-paginated state.
 *
 * Backed by a useReducer-style merge function so the hook stays unit-testable
 * without React. Handles de-duplication by `node.id` (a retried cursor may
 * re-return the same edge) and resets the entire window when the active
 * workspace changes.
 */

export type InvoiceNodeShape = { id: string };

export type InvoiceEdge<T extends InvoiceNodeShape = InvoiceNodeShape> = {
  cursor: string;
  node: T;
};

export type InvoicePage<T extends InvoiceNodeShape = InvoiceNodeShape> = {
  edges: InvoiceEdge<T>[];
  endCursor: string | null;
  hasNextPage: boolean;
};

export type InvoicePaginationState<
  T extends InvoiceNodeShape = InvoiceNodeShape,
> = {
  edges: InvoiceEdge<T>[];
  endCursor: string | null;
  hasNextPage: boolean;
  workspaceId: string | null;
};

export const emptyInvoicePaginationState = <
  T extends InvoiceNodeShape = InvoiceNodeShape,
>(): InvoicePaginationState<T> => ({
  edges: [],
  endCursor: null,
  hasNextPage: false,
  workspaceId: null,
});

export const mergeInvoicePage = <T extends InvoiceNodeShape>(
  state: InvoicePaginationState<T>,
  page: InvoicePage<T>,
): InvoicePaginationState<T> => {
  if (page.edges.length === 0) {
    return {
      ...state,
      endCursor: page.endCursor ?? state.endCursor,
      hasNextPage: page.hasNextPage,
    };
  }
  const seen = new Set(state.edges.map((edge) => edge.node.id));
  const merged = [...state.edges];
  for (const edge of page.edges) {
    if (!seen.has(edge.node.id)) {
      merged.push(edge);
      seen.add(edge.node.id);
    }
  }
  return {
    edges: merged,
    endCursor: page.endCursor,
    hasNextPage: page.hasNextPage,
    workspaceId: state.workspaceId,
  };
};

export const resetForWorkspace = <T extends InvoiceNodeShape>(
  state: InvoicePaginationState<T>,
  workspaceId: string,
): InvoicePaginationState<T> => {
  if (state.workspaceId === workspaceId) return state;
  return {
    edges: [],
    endCursor: null,
    hasNextPage: false,
    workspaceId,
  };
};
