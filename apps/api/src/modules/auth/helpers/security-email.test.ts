import type { Repositories } from "@runsheet/database";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EmailConfig } from "@/modules/email/config";
import {
  enqueueGoogleIdentityLinkedEmail,
  enqueueGoogleIdentityUnlinkedEmail,
  enqueuePasswordChangedEmail,
} from "./security-email";

const enqueueEmailMock = vi.hoisted(() => vi.fn());

vi.mock("@/modules/email/outbox/enqueue", () => ({
  enqueueEmail: enqueueEmailMock,
}));

describe("enqueuePasswordChangedEmail", () => {
  beforeEach(() => {
    enqueueEmailMock.mockReset();
    enqueueEmailMock.mockResolvedValue({
      status: "queued",
      id: "outbox-1",
      deduped: false,
    });
  });

  it("passes the full request IP into the password-changed email", async () => {
    await enqueuePasswordChangedEmail({} as Repositories, {} as EmailConfig, {
      to: "ellen.maas@example.com",
      dashboardOrigin: "https://app.runsheet.events",
      changedAt: new Date("2026-05-19T09:00:00.000Z"),
      context: { ip: "203.0.113.42" },
      userId: "user-1",
    });

    const input = enqueueEmailMock.mock.calls[0]?.[2]?.input;
    expect(input).toMatchObject({
      templateKey: "system.password_changed.v1",
      ipAddress: "203.0.113.42",
      secureAccountUrl:
        "https://app.runsheet.events/workspaces?account=password",
      reviewSessionsUrl:
        "https://app.runsheet.events/workspaces?account=sessions",
    });
  });

  it("marks Google linked and unlinked emails as critical security email", async () => {
    await enqueueGoogleIdentityLinkedEmail(
      {} as Repositories,
      {} as EmailConfig,
      {
        to: "ellen.maas@example.com",
        dashboardOrigin: "https://app.runsheet.events",
        linkedAt: new Date("2026-05-19T09:00:00.000Z"),
        context: { ip: "203.0.113.42" },
        userId: "user-1",
      },
    );
    await enqueueGoogleIdentityUnlinkedEmail(
      {} as Repositories,
      {} as EmailConfig,
      {
        to: "ellen.maas@example.com",
        dashboardOrigin: "https://app.runsheet.events",
        unlinkedAt: new Date("2026-05-19T10:00:00.000Z"),
        context: { ip: "203.0.113.42" },
        userId: "user-1",
      },
    );

    expect(enqueueEmailMock.mock.calls[0]?.[2]).toMatchObject({
      input: {
        templateKey: "system.google_identity_linked.v1",
        accountGoogleUrl:
          "https://app.runsheet.events/workspaces?account=google",
      },
      metadata: { userId: "user-1", criticality: "critical" },
    });
    expect(enqueueEmailMock.mock.calls[1]?.[2]).toMatchObject({
      input: {
        templateKey: "system.google_identity_unlinked.v1",
        accountGoogleUrl:
          "https://app.runsheet.events/workspaces?account=google",
      },
      metadata: { userId: "user-1", criticality: "critical" },
    });
  });
});
