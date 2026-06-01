import { describe, expect, it, vi } from "vitest";
import { encodeInvoiceCursor } from "../helpers/invoice-cursor";
import { workspaceBillingInvoicesResolver } from "./workspace-billing-invoices";

const WORKSPACE_ID = "7f3f1b8e-6e21-4c63-b8c4-2f8a6a2b9d31";

describe("workspaceBillingInvoicesResolver", () => {
  it("returns an empty connection without calling Stripe when the workspace has no customer", async () => {
    const ctx = makeContext({
      billing: { stripeCustomerId: null },
      invoices: [],
    });

    const result = await resolveInvoices(ctx, {
      workspaceId: WORKSPACE_ID,
      first: null,
      after: null,
    });

    expect(result).toEqual({
      edges: [],
      pageInfo: { hasNextPage: false, endCursor: null },
    });
    expect(ctx.billingStripe.listInvoices).not.toHaveBeenCalled();
  });

  it("fetches first plus one invoices, maps the first page, and returns opaque ids and cursors", async () => {
    const ctx = makeContext({
      billing: { stripeCustomerId: "cus_paid" },
      invoices: [
        invoice("in_1", 5000, "paid"),
        invoice("in_2", 2500, "open"),
        invoice("in_3", 1250, "draft"),
      ],
    });

    const result = await resolveInvoices(ctx, {
      workspaceId: WORKSPACE_ID,
      first: 2,
      after: null,
    });

    expect(ctx.billingStripe.listInvoices).toHaveBeenCalledWith({
      customerId: "cus_paid",
      limit: 3,
    });
    expect(result.pageInfo.hasNextPage).toBe(true);
    expect(result.pageInfo.endCursor).toBe(result.edges[1]?.cursor);
    expect(result.edges).toHaveLength(2);
    expect(result.edges[0]?.cursor).not.toContain("in_1");
    expect(result.edges[0]?.node.id).not.toContain("in_1");
    expect(result.edges[0]?.node).toMatchObject({
      amountDueCents: 5000,
      currency: "eur",
      status: "paid",
      hostedInvoiceUrl: "https://stripe.example/in_1",
      invoicePdfUrl: "https://stripe.example/in_1.pdf",
    });
    expect(result.edges[0]?.node.createdAt).toEqual(
      new Date("2026-05-20T10:00:00.000Z"),
    );
  });

  it("passes decoded cursor material to Stripe as starting_after", async () => {
    const ctx = makeContext({
      billing: { stripeCustomerId: "cus_paid" },
      invoices: [invoice("in_4", 7000, "paid")],
    });

    await resolveInvoices(ctx, {
      workspaceId: WORKSPACE_ID,
      first: 1,
      after: encodeInvoiceCursor("in_3"),
    });

    expect(ctx.billingStripe.listInvoices).toHaveBeenCalledWith({
      customerId: "cus_paid",
      limit: 2,
      startingAfter: "in_3",
    });
  });

  it("defaults invoice pages to ten visible nodes plus one lookahead", async () => {
    const ctx = makeContext({
      billing: { stripeCustomerId: "cus_paid" },
      invoices: [],
    });

    await resolveInvoices(ctx, {
      workspaceId: WORKSPACE_ID,
      first: null,
      after: null,
    });

    expect(ctx.billingStripe.listInvoices).toHaveBeenCalledWith({
      customerId: "cus_paid",
      limit: 11,
    });
  });

  it("rejects malformed cursors with INVALID_INPUT before calling Stripe", async () => {
    const ctx = makeContext({
      billing: { stripeCustomerId: "cus_paid" },
      invoices: [],
    });

    await expect(
      resolveInvoices(ctx, {
        workspaceId: WORKSPACE_ID,
        first: 1,
        after: "bad-cursor",
      }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
    expect(ctx.billingStripe.listInvoices).not.toHaveBeenCalled();
  });

  it("caps page size at the billing invoice maximum", async () => {
    const ctx = makeContext({
      billing: { stripeCustomerId: "cus_paid" },
      invoices: [],
    });

    await resolveInvoices(ctx, {
      workspaceId: WORKSPACE_ID,
      first: 999,
      after: null,
    });

    expect(ctx.billingStripe.listInvoices).toHaveBeenCalledWith({
      customerId: "cus_paid",
      limit: 26,
    });
  });

  it("enforces workspace billing invoice permission before reading billing state", async () => {
    const ctx = makeContext({
      billing: { stripeCustomerId: "cus_paid" },
      invoices: [],
      permissions: [],
    });

    await expect(
      resolveInvoices(ctx, {
        workspaceId: WORKSPACE_ID,
        first: null,
        after: null,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(ctx.repos.workspaceBilling.findByWorkspaceId).not.toHaveBeenCalled();
    expect(ctx.billingStripe.listInvoices).not.toHaveBeenCalled();
  });
});

const invoice = (id: string, amountDueCents: number, status: string) => ({
  stripeInvoiceId: id,
  amountDueCents,
  currency: "eur",
  status,
  createdAt: new Date("2026-05-20T10:00:00.000Z"),
  hostedInvoiceUrl: `https://stripe.example/${id}`,
  invoicePdfUrl: `https://stripe.example/${id}.pdf`,
});

type TestContext = {
  user: { id: string };
  session: { id: string };
  loaders: {
    workspaceMembershipByUserAndWorkspace: { load: ReturnType<typeof vi.fn> };
    workspaceById: { load: ReturnType<typeof vi.fn> };
    roleById: { load: ReturnType<typeof vi.fn> };
  };
  repos: {
    workspaceBilling: { findByWorkspaceId: ReturnType<typeof vi.fn> };
  };
  billingStripe: { listInvoices: ReturnType<typeof vi.fn> };
};

type ResolverArgs = {
  workspaceId: string;
  first: number | null;
  after: string | null;
};

type ResolverResult = {
  edges: Array<{
    cursor: string;
    node: {
      id: string;
      amountDueCents: number;
      currency: string;
      status: string;
      createdAt: Date;
      hostedInvoiceUrl: string | null;
      invoicePdfUrl: string | null;
    };
  }>;
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
};

const resolveInvoices = (ctx: TestContext, args: ResolverArgs) =>
  (
    workspaceBillingInvoicesResolver as unknown as (
      parent: unknown,
      args: ResolverArgs,
      ctx: TestContext,
      info: unknown,
    ) => Promise<ResolverResult>
  )({}, args, ctx, {});

const makeContext = (args: {
  billing: { stripeCustomerId: string | null } | null;
  invoices: ReturnType<typeof invoice>[];
  permissions?: string[];
}): TestContext => ({
  user: { id: "user-1" },
  session: { id: "session-1" },
  loaders: {
    workspaceMembershipByUserAndWorkspace: {
      load: vi.fn().mockResolvedValue({
        id: "membership-1",
        roleId: "role-1",
        userId: "user-1",
        workspaceId: WORKSPACE_ID,
      }),
    },
    workspaceById: {
      load: vi.fn().mockResolvedValue({
        id: WORKSPACE_ID,
        deactivatedAt: null,
      }),
    },
    roleById: {
      load: vi.fn().mockResolvedValue({
        id: "role-1",
        deletedAt: null,
        permissions: args.permissions ?? ["workspace.billing.view_invoices"],
      }),
    },
  },
  repos: {
    workspaceBilling: {
      findByWorkspaceId: vi.fn().mockResolvedValue(args.billing),
    },
  },
  billingStripe: {
    listInvoices: vi.fn().mockResolvedValue(args.invoices),
  },
});
