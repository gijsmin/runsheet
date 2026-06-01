import type { Repositories } from "@runsheet/database";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EmailConfig } from "../config";
import { enqueueEmail } from "./enqueue";

const renderEmailMock = vi.hoisted(() => vi.fn());

vi.mock("@runsheet/email/render", () => ({
  renderEmail: renderEmailMock,
}));

describe("enqueueEmail preference enforcement", () => {
  beforeEach(() => {
    renderEmailMock.mockReset();
    renderEmailMock.mockResolvedValue({
      subject: "Subject",
      html: "<p>Hello</p>",
      text: "Hello",
      version: 1,
      bodyRetentionMs: 60_000,
      criticality: "best_effort",
      locale: "en",
    });
  });

  it("throws before render or insert when a configurable email has no recipient user id", async () => {
    const repos = createRepos({ enabled: true });

    await expect(
      enqueueEmail(repos, config, {
        to: "user@example.com",
        input: {
          templateKey: "system.workspace_deactivated.v1",
          workspaceName: "Acme",
          deactivatedByName: "Owner",
          deactivatedAt: new Date("2026-05-19T10:00:00.000Z"),
        },
      }),
    ).rejects.toThrow(/recipientUserId/);

    expect(renderEmailMock).not.toHaveBeenCalled();
    expect(repos.emailOutbox.insertQueued).not.toHaveBeenCalled();
  });

  it("returns skipped and creates no outbox row when a configurable type is disabled", async () => {
    const repos = createRepos({ enabled: false });

    const result = await enqueueEmail(repos, config, {
      to: "user@example.com",
      recipientUserId: "user-1",
      input: {
        templateKey: "system.workspace_deactivated.v1",
        workspaceName: "Acme",
        deactivatedByName: "Owner",
        deactivatedAt: new Date("2026-05-19T10:00:00.000Z"),
      },
    });

    expect(result).toEqual({
      status: "skipped",
      reason: "preference_disabled",
    });
    expect(renderEmailMock).not.toHaveBeenCalled();
    expect(repos.emailOutbox.insertQueued).not.toHaveBeenCalled();
  });

  it("enqueues mandatory emails even when a stray preference row is disabled", async () => {
    const repos = createRepos({ enabled: false });

    const result = await enqueueEmail(repos, config, {
      to: "user@example.com",
      recipientUserId: "user-1",
      input: {
        templateKey: "system.password_changed.v1",
        accountEmail: "user@example.com",
        changedAt: new Date("2026-05-19T10:00:00.000Z"),
        where: "Current session",
        device: "Current device",
        ipAddress: "203.0.113.42",
        secureAccountUrl: "https://app.runsheet.events/?account=password",
        reviewSessionsUrl: "https://app.runsheet.events/?account=sessions",
      },
    });

    expect(result).toEqual({
      status: "queued",
      id: "outbox-1",
      deduped: false,
    });
    expect(repos.emailPreferences.isEnabledForUser).not.toHaveBeenCalled();
    expect(repos.emailOutbox.insertQueued).toHaveBeenCalledTimes(1);
  });

  it("enqueues Google identity security emails as mandatory even when a stray preference row is disabled", async () => {
    const repos = createRepos({ enabled: false });

    const result = await enqueueEmail(repos, config, {
      to: "user@example.com",
      recipientUserId: "user-1",
      input: {
        templateKey: "system.google_identity_linked.v1",
        accountEmail: "user@example.com",
        linkedAt: new Date("2026-05-19T10:00:00.000Z"),
        ipAddress: "203.0.113.42",
        accountGoogleUrl:
          "https://app.runsheet.events/workspaces?account=google",
      },
    });

    expect(result).toEqual({
      status: "queued",
      id: "outbox-1",
      deduped: false,
    });
    expect(repos.emailPreferences.isEnabledForUser).not.toHaveBeenCalled();
    expect(repos.emailOutbox.insertQueued).toHaveBeenCalledTimes(1);
  });

  it("enqueues billing payment failures as mandatory even when a stray preference row is disabled", async () => {
    const repos = createRepos({ enabled: false });

    const result = await enqueueEmail(repos, config, {
      to: "owner@example.com",
      recipientUserId: "owner-1",
      input: {
        templateKey: "system.billing.payment_failed.v1",
        workspaceName: "Acme Events",
        planName: "Pro",
        billingInterval: "monthly",
        amountDue: "€59.00",
        billingSettingsUrl: "https://app.runsheet.events/acme/settings/billing",
      },
    });

    expect(result).toEqual({
      status: "queued",
      id: "outbox-1",
      deduped: false,
    });
    expect(repos.emailPreferences.isEnabledForUser).not.toHaveBeenCalled();
    expect(repos.emailOutbox.insertQueued).toHaveBeenCalledTimes(1);
  });

  it("skips configurable billing emails when the owner opted out", async () => {
    const repos = createRepos({ enabled: false });

    const result = await enqueueEmail(repos, config, {
      to: "owner@example.com",
      recipientUserId: "owner-1",
      input: {
        templateKey: "system.billing.payment_succeeded.v1",
        workspaceName: "Acme Events",
        planName: "Pro",
        billingInterval: "monthly",
        amountPaid: "€59.00",
        billingSettingsUrl: "https://app.runsheet.events/acme/settings/billing",
      },
    });

    expect(result).toEqual({
      status: "skipped",
      reason: "preference_disabled",
    });
    expect(repos.emailOutbox.insertQueued).not.toHaveBeenCalled();
  });
});

const config = {
  fromAddress: "Runsheet <no-reply@localhost>",
  fromName: "Runsheet",
  replyTo: null,
  recipientHashSecret: "recipient-hash-secret",
  internalHmacSecret: "internal-hmac-secret",
  outboxBodyEncryptionKey: "ZGV2LW9ubHktaW5zZWN1cmUtb3V0Ym94LWtleS0zMmI",
  maxAttempts: 5,
  forgotPasswordCollapseSeconds: 60,
  publicApiOrigin: "http://localhost:3000",
  unsubscribeTokenSecret: "unsubscribe-secret",
  dashboardOrigin: "http://localhost:3300",
} satisfies EmailConfig;

const createRepos = (args: { enabled: boolean }) =>
  ({
    emailPreferences: {
      isEnabledForUser: vi.fn(async () => args.enabled),
    },
    emailOutbox: {
      insertQueued: vi.fn(async () => ({
        row: { id: "outbox-1" },
        deduped: false,
      })),
    },
  }) as unknown as Repositories;
