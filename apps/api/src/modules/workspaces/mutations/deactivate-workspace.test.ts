import { logger } from "@runsheet/observability";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { enqueueEmail } from "@/modules/email/outbox/enqueue";
import { deactivateWorkspaceResolver } from "./deactivate-workspace";

vi.mock("@runsheet/observability", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@runsheet/observability")>()),
  logger: {
    warn: vi.fn(),
  },
}));

vi.mock("@/modules/email/outbox/enqueue", () => ({
  enqueueEmail: vi.fn(),
}));

describe("deactivateWorkspaceResolver", () => {
  beforeEach(() => {
    vi.mocked(enqueueEmail).mockReset();
    vi.mocked(logger.warn).mockReset();
  });

  it("commits deactivation when best-effort member email enqueue fails", async () => {
    vi.mocked(enqueueEmail).mockRejectedValue(new Error("mail outage"));

    const workspace = createWorkspace({ deactivatedAt: null });
    const deactivated = createWorkspace({
      deactivatedAt: new Date("2026-05-19T12:00:00.000Z"),
      deactivatedBy: "owner-1",
    });
    const activityInsert = vi.fn(async () => ({}));
    const repos = createRepos({
      workspace,
      deactivated,
      activityInsert,
    });

    const resolver = deactivateWorkspaceResolver as unknown as (
      parent: unknown,
      args: {
        workspaceId: string;
        input: { reason: string };
      },
      ctx: unknown,
      info: unknown,
    ) => Promise<{ workspace: { id: string } }>;

    const result = await resolver(
      {},
      {
        workspaceId: workspace.id,
        input: { reason: "email outage should not block" },
      },
      {
        user: createUser("owner-1", "owner@example.com"),
        session: { id: "session-1" },
        repos,
        loaders: createLoaders(repos),
        db: {
          transaction: async (
            callback: (args: { repos: typeof repos }) => Promise<unknown>,
          ) => callback({ repos }),
        },
      } as never,
      {} as never,
    );

    expect(result.workspace.id).toBe(workspace.id);
    expect(repos.workspaces.deactivateIfActive).toHaveBeenCalledWith(
      expect.objectContaining({
        id: workspace.id,
        deactivatedBy: "owner-1",
      }),
    );
    expect(activityInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "workspace.deactivated",
        metadata: {},
      }),
    );
    expect(repos.billingActionOutbox.createPending).not.toHaveBeenCalled();
    expect(enqueueEmail).toHaveBeenCalledTimes(1);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({
        workspace_id: workspace.id,
        msg: "workspaces.deactivation_email_enqueue_failed",
      }),
    );
  });

  it("requires the workspace Owner system role even when a role has the permission key", async () => {
    const workspace = createWorkspace({ deactivatedAt: null });
    const repos = createRepos({
      workspace,
      deactivated: createWorkspace({ deactivatedAt: new Date() }),
      activityInsert: vi.fn(),
      role: {
        id: "role-custom",
        scope: "workspace",
        key: null,
        isSystem: false,
        permissions: ["workspace.deactivate"],
        deletedAt: null,
      },
    });

    const resolver = deactivateWorkspaceResolver as unknown as (
      parent: unknown,
      args: {
        workspaceId: string;
        input: null;
      },
      ctx: unknown,
      info: unknown,
    ) => Promise<unknown>;

    await expect(
      resolver(
        {},
        { workspaceId: workspace.id, input: null },
        {
          user: createUser("owner-1", "owner@example.com"),
          session: { id: "session-1" },
          repos,
          loaders: createLoaders(repos),
          db: {
            transaction: async (
              callback: (args: { repos: typeof repos }) => Promise<unknown>,
            ) => callback({ repos }),
          },
        } as never,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(repos.workspaces.deactivateIfActive).not.toHaveBeenCalled();
  });

  it("enqueues subscription cancellation without calling Stripe inline", async () => {
    const workspace = createWorkspace({ deactivatedAt: null });
    const deactivated = createWorkspace({
      deactivatedAt: new Date("2026-05-19T12:00:00.000Z"),
      deactivatedBy: "owner-1",
    });
    const repos = createRepos({
      workspace,
      deactivated,
      activityInsert: vi.fn(),
      billing: {
        workspaceId: workspace.id,
        stripeSubscriptionId: "sub_unit_123",
        cancelAtPeriodEnd: false,
      },
    });
    const billingStripe = {
      setSubscriptionCancelAtPeriodEnd: vi.fn(async () => {
        throw new Error("Stripe should not be called inline");
      }),
    };

    const resolver = deactivateWorkspaceResolver as unknown as (
      parent: unknown,
      args: {
        workspaceId: string;
        input: null;
      },
      ctx: unknown,
      info: unknown,
    ) => Promise<{ workspace: { id: string } }>;

    const result = await resolver(
      {},
      { workspaceId: workspace.id, input: null },
      {
        user: createUser("owner-1", "owner@example.com"),
        session: { id: "session-1" },
        repos,
        loaders: createLoaders(repos),
        billingStripe,
        db: {
          transaction: async (
            callback: (args: { repos: typeof repos }) => Promise<unknown>,
          ) => callback({ repos }),
        },
      } as never,
      {} as never,
    );

    expect(result.workspace.id).toBe(workspace.id);
    expect(
      billingStripe.setSubscriptionCancelAtPeriodEnd,
    ).not.toHaveBeenCalled();
    expect(repos.billingActionOutbox.createPending).toHaveBeenCalledWith({
      workspaceId: workspace.id,
      actionType: "cancel_subscription_at_period_end",
      payload: {},
      stripeSubscriptionId: "sub_unit_123",
    });
  });
});

// Loader stubs mirroring the production DataLoaders the access path reads,
// backed by the same repo mocks.
const createLoaders = (repos: ReturnType<typeof createRepos>) => ({
  workspaceMembershipByUserAndWorkspace: {
    load: () => repos.workspaceMemberships.findActiveByUserAndWorkspace(),
  },
  workspaceById: { load: () => repos.workspaces.findById() },
  roleById: { load: () => repos.roles.findById() },
});

const createRepos = (args: {
  workspace: ReturnType<typeof createWorkspace>;
  deactivated: ReturnType<typeof createWorkspace>;
  activityInsert: ReturnType<typeof vi.fn>;
  role?: {
    id: string;
    scope: string;
    key: string | null;
    isSystem: boolean;
    permissions: string[];
    deletedAt: null;
  };
  billing?: {
    workspaceId: string;
    stripeSubscriptionId: string | null;
    cancelAtPeriodEnd: boolean;
  };
}) => ({
  workspaceMemberships: {
    findActiveByUserAndWorkspace: vi.fn(async () => ({
      id: "membership-owner",
      workspaceId: args.workspace.id,
      userId: "owner-1",
      roleId: "role-owner",
      status: "active",
    })),
    listForWorkspace: vi.fn(async () => [
      { userId: "owner-1" },
      { userId: "member-1" },
    ]),
  },
  roles: {
    findById: vi.fn(
      async () =>
        args.role ?? {
          id: "role-owner",
          scope: "workspace",
          key: "owner",
          isSystem: true,
          permissions: ["workspace.deactivate"],
          deletedAt: null,
        },
    ),
  },
  workspaces: {
    findById: vi.fn(async () => args.workspace),
    deactivateIfActive: vi.fn(async () => args.deactivated),
  },
  users: {
    findByIds: vi.fn(async () => [
      createUser("member-1", "member@example.com"),
    ]),
  },
  activityLog: {
    insert: args.activityInsert,
  },
  workspaceBilling: {
    findByWorkspaceIdForUpdate: vi.fn(async () => args.billing ?? null),
  },
  billingActionOutbox: {
    findActiveByWorkspaceAndAction: vi.fn(async () => null),
    createPending: vi.fn(async () => ({ id: "billing-outbox-1" })),
  },
});

const createWorkspace = (overrides: {
  deactivatedAt: Date | null;
  deactivatedBy?: string | null;
}) => ({
  id: "workspace-1",
  name: "Workspace One",
  slug: "workspace-one",
  logoFileId: null,
  deactivatedAt: overrides.deactivatedAt,
  deactivatedBy: overrides.deactivatedBy ?? null,
  createdAt: new Date("2026-05-18T12:00:00.000Z"),
  updatedAt: new Date("2026-05-18T12:00:00.000Z"),
});

const createUser = (id: string, email: string) => ({
  id,
  email,
  firstName: id === "owner-1" ? "Owner" : "Member",
  lastName: null,
  avatarFileId: null,
  language: "en",
  timezone: null,
  createdAt: new Date("2026-05-18T12:00:00.000Z"),
});
