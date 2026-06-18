import { logger } from "@runsheet/observability";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { enqueueEmail } from "@/modules/email/outbox/enqueue";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";
import { createWorkspaceResolver } from "./create-workspace";

vi.mock("@runsheet/observability", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@runsheet/observability")>()),
  logger: { warn: vi.fn() },
}));

vi.mock("@/modules/email/outbox/enqueue", () => ({
  enqueueEmail: vi.fn(),
}));

vi.mock("@/modules/email/outbox/publish-email-send-requested", () => ({
  publishEmailSendRequested: vi.fn(),
}));

describe("createWorkspaceResolver welcome email", () => {
  beforeEach(() => {
    vi.mocked(enqueueEmail).mockReset();
    vi.mocked(publishEmailSendRequested).mockReset();
    vi.mocked(logger.warn).mockReset();
  });

  it("enqueues the welcome email for the user's first workspace and publishes it post-commit", async () => {
    vi.mocked(enqueueEmail).mockResolvedValue({
      status: "queued",
      id: "welcome-outbox-1",
      deduped: false,
    });
    const repos = createRepos({ hasExistingMembership: false });

    const result = await invokeResolver(repos);

    expect(result.id).toBe("workspace-1");
    expect(repos.workspaceMemberships.existsAnyByUser).toHaveBeenCalledWith(
      "user-1",
    );
    expect(enqueueEmail).toHaveBeenCalledTimes(1);
    expect(enqueueEmail).toHaveBeenCalledWith(
      repos,
      expect.anything(),
      expect.objectContaining({
        to: "owner@example.com",
        recipientUserId: "user-1",
        input: expect.objectContaining({
          templateKey: "system.workspace_ready.v1",
          firstName: "Ada",
          workspaceName: "Acme Events",
        }),
      }),
    );
    expect(publishEmailSendRequested).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        outboxId: "welcome-outbox-1",
        workspaceId: "workspace-1",
      }),
    );
  });

  it("does not enqueue the welcome email when the user already has a workspace", async () => {
    const repos = createRepos({ hasExistingMembership: true });

    const result = await invokeResolver(repos);

    expect(result.id).toBe("workspace-1");
    expect(enqueueEmail).not.toHaveBeenCalled();
    expect(publishEmailSendRequested).not.toHaveBeenCalled();
  });

  it("commits the workspace when the best-effort welcome email enqueue fails", async () => {
    vi.mocked(enqueueEmail).mockRejectedValue(new Error("mail outage"));
    const repos = createRepos({ hasExistingMembership: false });

    const result = await invokeResolver(repos);

    expect(result.id).toBe("workspace-1");
    expect(repos.workspaceMemberships.create).toHaveBeenCalledTimes(1);
    expect(publishEmailSendRequested).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({
        msg: "workspaces.welcome_email_enqueue_failed",
      }),
    );
  });
});

const invokeResolver = async (
  repos: ReturnType<typeof createRepos>,
): Promise<{ id: string }> => {
  const resolver = createWorkspaceResolver as unknown as (
    parent: unknown,
    args: { input: { name: string; slug?: string } },
    ctx: unknown,
    info: unknown,
  ) => Promise<{ id: string }>;

  return resolver(
    {},
    { input: { name: "Acme Events", slug: "acme-events" } },
    {
      user: {
        id: "user-1",
        email: "owner@example.com",
        firstName: "Ada",
        lastName: "Lovelace",
        language: "en",
      },
      session: { id: "session-1", userId: "user-1" },
      requestId: "req-1",
      pubsub: {},
      repos,
      db: {
        transaction: async (
          callback: (args: { repos: typeof repos }) => Promise<unknown>,
        ) => callback({ repos }),
      },
    } as never,
    {} as never,
  );
};

const createWorkspaceRow = () => ({
  id: "workspace-1",
  name: "Acme Events",
  slug: "acme-events",
  logoFileId: null,
  defaultTimezone: null,
  defaultLocale: null,
  startOfWeek: null,
  deactivatedAt: null,
  deactivatedBy: null,
  createdAt: new Date("2026-06-18T12:00:00.000Z"),
  updatedAt: new Date("2026-06-18T12:00:00.000Z"),
});

const createRepos = (args: { hasExistingMembership: boolean }) => ({
  roles: {
    findByScopeAndKey: vi.fn(async () => ({
      id: "role-owner",
      scope: "workspace",
      key: "owner",
    })),
  },
  workspaceMemberships: {
    existsAnyByUser: vi.fn(async () => args.hasExistingMembership),
    create: vi.fn(async () => ({ id: "membership-1" })),
  },
  workspaces: {
    create: vi.fn(async () => createWorkspaceRow()),
  },
  workspaceBilling: {
    createFreeForWorkspace: vi.fn(async () => ({})),
  },
  activityLog: {
    insert: vi.fn(async () => ({})),
  },
});
