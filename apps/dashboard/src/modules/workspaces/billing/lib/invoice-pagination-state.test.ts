import { describe, expect, it } from "vitest";
import {
  emptyInvoicePaginationState,
  type InvoiceEdge,
  type InvoicePage,
  type InvoicePaginationState,
  mergeInvoicePage,
  resetForWorkspace,
} from "@/modules/workspaces/billing/lib/invoice-pagination-state";

const edge = (id: string, cursor = id): InvoiceEdge => ({
  cursor,
  node: { id },
});

const page = (
  edges: InvoiceEdge[],
  endCursor: string | null,
  hasNextPage: boolean,
): InvoicePage => ({ edges, endCursor, hasNextPage });

describe("invoice pagination state", () => {
  describe("emptyInvoicePaginationState", () => {
    it("starts with no edges, no cursor, no next page, no workspace", () => {
      expect(emptyInvoicePaginationState()).toEqual({
        edges: [],
        endCursor: null,
        hasNextPage: false,
        workspaceId: null,
      });
    });
  });

  describe("mergeInvoicePage", () => {
    const initial: InvoicePaginationState = {
      edges: [edge("a"), edge("b")],
      endCursor: "b",
      hasNextPage: true,
      workspaceId: "ws1",
    };

    it("appends a new page of edges", () => {
      const result = mergeInvoicePage(
        initial,
        page([edge("c"), edge("d")], "d", true),
      );
      expect(result.edges.map((e) => e.node.id)).toEqual(["a", "b", "c", "d"]);
      expect(result.endCursor).toBe("d");
      expect(result.hasNextPage).toBe(true);
    });

    it("de-dupes by node.id when the cursor was retried", () => {
      const result = mergeInvoicePage(
        initial,
        page([edge("b"), edge("c")], "c", false),
      );
      expect(result.edges.map((e) => e.node.id)).toEqual(["a", "b", "c"]);
      expect(result.endCursor).toBe("c");
      expect(result.hasNextPage).toBe(false);
    });

    it("flips hasNextPage to false on the last page", () => {
      const result = mergeInvoicePage(initial, page([edge("c")], "c", false));
      expect(result.hasNextPage).toBe(false);
    });

    it("preserves workspaceId on merge", () => {
      const result = mergeInvoicePage(initial, page([edge("c")], "c", false));
      expect(result.workspaceId).toBe("ws1");
    });

    it("returns the existing state when given an empty incoming page", () => {
      const result = mergeInvoicePage(initial, page([], "b", false));
      expect(result.edges.map((e) => e.node.id)).toEqual(["a", "b"]);
      expect(result.endCursor).toBe("b");
      expect(result.hasNextPage).toBe(false);
    });
  });

  describe("resetForWorkspace", () => {
    it("clears edges when the workspaceId changes", () => {
      const before: InvoicePaginationState = {
        edges: [edge("a")],
        endCursor: "a",
        hasNextPage: true,
        workspaceId: "ws1",
      };
      expect(resetForWorkspace(before, "ws2")).toEqual({
        edges: [],
        endCursor: null,
        hasNextPage: false,
        workspaceId: "ws2",
      });
    });

    it("returns the same instance when the workspaceId is unchanged", () => {
      const before: InvoicePaginationState = {
        edges: [edge("a")],
        endCursor: "a",
        hasNextPage: true,
        workspaceId: "ws1",
      };
      const result = resetForWorkspace(before, "ws1");
      expect(result).toBe(before);
    });

    it("initialises when there was no previous workspace", () => {
      expect(resetForWorkspace(emptyInvoicePaginationState(), "ws1")).toEqual({
        edges: [],
        endCursor: null,
        hasNextPage: false,
        workspaceId: "ws1",
      });
    });
  });
});
