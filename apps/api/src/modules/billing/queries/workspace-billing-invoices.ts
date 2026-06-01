import type { Invoice, QueryResolvers } from "@generated/resolvers";
import type { BillingStripeInvoice } from "@runsheet/billing/stripe-client";
import { ApiError } from "@/core/errors/api-error";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import {
  decodeInvoiceCursor,
  encodeInvoiceCursor,
  encodeInvoiceNodeId,
} from "../helpers/invoice-cursor";

const DEFAULT_FIRST = 10;
const MAX_FIRST = 25;

type InvoiceConnectionResult = {
  edges: Array<{ cursor: string; node: Invoice }>;
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
};

const emptyConnection = (): InvoiceConnectionResult => ({
  edges: [],
  pageInfo: {
    hasNextPage: false,
    endCursor: null,
  },
});

export const workspaceBillingInvoicesResolver: NonNullable<
  QueryResolvers["workspaceBillingInvoices"]
> = async (_parent, args, ctx): Promise<InvoiceConnectionResult> => {
  await requireWorkspacePermission(
    ctx,
    args.workspaceId,
    "workspace.billing.view_invoices",
  );

  const first = normalizeFirst(args.first);
  const startingAfter = parseAfterCursor(args.after);
  const billing = await ctx.repos.workspaceBilling.findByWorkspaceId(
    args.workspaceId,
  );
  if (!billing) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Workspace billing row is missing",
    );
  }

  if (!billing.stripeCustomerId) {
    return emptyConnection();
  }

  const listInput = {
    customerId: billing.stripeCustomerId,
    limit: first + 1,
    ...(startingAfter ? { startingAfter } : {}),
  };
  const invoices = await ctx.billingStripe.listInvoices(listInput);
  const pageInvoices = invoices.slice(0, first);
  const edges = pageInvoices.map((invoice) => ({
    cursor: encodeInvoiceCursor(invoice.stripeInvoiceId),
    node: toInvoiceGraphQL(invoice),
  }));

  return {
    edges,
    pageInfo: {
      hasNextPage: invoices.length > first,
      endCursor: edges.at(-1)?.cursor ?? null,
    },
  };
};

const normalizeFirst = (first: number | null | undefined): number => {
  const value = first ?? DEFAULT_FIRST;
  if (!Number.isInteger(value)) {
    throw new ApiError("INVALID_INPUT", "Invalid page size");
  }
  return Math.min(Math.max(value, 1), MAX_FIRST);
};

const parseAfterCursor = (after: string | null | undefined): string | null => {
  if (!after) return null;
  const cursor = decodeInvoiceCursor(after);
  if (!cursor) throw new ApiError("INVALID_INPUT", "Invalid cursor");
  return cursor.stripeInvoiceId;
};

const toInvoiceGraphQL = (invoice: BillingStripeInvoice): Invoice => ({
  id: encodeInvoiceNodeId(invoice.stripeInvoiceId),
  amountDueCents: invoice.amountDueCents,
  currency: invoice.currency,
  status: invoice.status,
  createdAt: invoice.createdAt,
  hostedInvoiceUrl: invoice.hostedInvoiceUrl,
  invoicePdfUrl: invoice.invoicePdfUrl,
});
