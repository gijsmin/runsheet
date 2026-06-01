import type { Repositories } from "@runsheet/database";
import { describe, expect, it, vi } from "vitest";
import { parseEmailConfig } from "@/modules/email/config";
import {
  buildBillingEmailDedupeKey,
  enqueueBillingPaymentFailedEmail,
  formatStripeInvoiceAmount,
  resolveBillingEmailRecipient,
} from "./billing-emails";

describe("billing email helpers", () => {
  it("selects the active workspace Owner as billing recipient", async () => {
    const repos = createRecipientRepos();

    const recipient = await resolveBillingEmailRecipient(repos, "workspace-1");

    expect(recipient).toEqual({
      id: "owner-user",
      email: "owner@example.com",
      language: "en",
    });
  });

  it("returns null instead of throwing when the Owner recipient is missing", async () => {
    const repos = createRecipientRepos({ userMissing: true });

    await expect(
      resolveBillingEmailRecipient(repos, "workspace-1"),
    ).resolves.toBeNull();
  });

  it("returns null instead of broadcasting when no active Owner membership exists", async () => {
    const repos = createRecipientRepos({ ownerMembershipMissing: true });

    await expect(
      resolveBillingEmailRecipient(repos, "workspace-1"),
    ).resolves.toBeNull();
  });

  it("skips enqueueing safely when the workspace is deactivated", async () => {
    const repos = createRecipientRepos({ workspaceDeactivated: true });

    await enqueueBillingPaymentFailedEmail(repos, createEmailConfig(), {
      workspaceId: "workspace-1",
      planKey: "pro",
      billingInterval: "monthly",
      amountDue: "$59.00",
      eventIdHash: "hashed-event",
    });

    expect(repos.emailOutbox.insertQueued).not.toHaveBeenCalled();
  });

  it("formats Stripe invoice amount/currency without exposing invoice identifiers", () => {
    const invoice = {
      id: "in_hidden",
      amount_paid: 5900,
      currency: "eur",
    };
    const formatted = formatStripeInvoiceAmount(invoice);

    expect(formatted).toBe("€59.00");
    expect(formatted).not.toContain("in_hidden");
  });

  it("prefers amount due for failed-payment email payloads", () => {
    expect(
      formatStripeInvoiceAmount(
        {
          amount_paid: 0,
          amount_due: 5900,
          currency: "usd",
        },
        "due",
      ),
    ).toBe("$59.00");
  });

  it("builds stable cancellation dedupe keys shared by mutation and final webhook", () => {
    const effectiveAt = new Date("2026-06-19T12:00:00.000Z");

    expect(
      buildBillingEmailDedupeKey({
        workspaceId: "workspace-1",
        emailType: "subscription_canceled",
        effectiveAt,
      }),
    ).toBe(
      buildBillingEmailDedupeKey({
        workspaceId: "workspace-1",
        emailType: "subscription_canceled",
        effectiveAt,
      }),
    );
  });
});

const createRecipientRepos = (
  options: {
    ownerMembershipMissing?: boolean;
    userMissing?: boolean;
    workspaceDeactivated?: boolean;
  } = {},
): Repositories =>
  ({
    roles: {
      findByScopeAndKey: vi.fn(async () => ({
        id: "owner-role",
        scope: "workspace",
        key: "owner",
      })),
    },
    workspaceMemberships: {
      listForWorkspace: vi.fn(async () => [
        {
          id: "member-admin",
          workspaceId: "workspace-1",
          userId: "admin-user",
          roleId: "admin-role",
          status: "active",
        },
        ...(options.ownerMembershipMissing
          ? []
          : [
              {
                id: "member-owner",
                workspaceId: "workspace-1",
                userId: "owner-user",
                roleId: "owner-role",
                status: "active",
              },
            ]),
      ]),
    },
    users: {
      findById: vi.fn(async (id: string) =>
        options.userMissing || id !== "owner-user"
          ? null
          : {
              id: "owner-user",
              email: "owner@example.com",
              language: "en",
            },
      ),
    },
    workspaces: {
      findById: vi.fn(async () => ({
        id: "workspace-1",
        name: "Acme",
        slug: "acme",
        deactivatedAt: options.workspaceDeactivated ? new Date() : null,
      })),
    },
    emailPreferences: {
      isEnabledForUser: vi.fn(async () => true),
    },
    emailOutbox: {
      insertQueued: vi.fn(),
    },
  }) as unknown as Repositories;

const createEmailConfig = () =>
  parseEmailConfig(
    {
      MAIL_PUBLIC_API_ORIGIN: "https://api.example.com",
    },
    {
      isProduction: false,
      dashboardOrigin: "https://app.example.com",
      tokenSecret: "test-unsubscribe-secret",
    },
  );
