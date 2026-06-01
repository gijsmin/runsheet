import { describe, expect, it, vi } from "vitest";
import { workspaceResolver } from "./workspace";

const callWorkspaceResolver = workspaceResolver as unknown as (
  parent: unknown,
  args: { id?: string; slug?: string },
  ctx: unknown,
  info: never,
) => Promise<unknown>;

const workspaceRow = {
  id: "workspace-1",
  name: "Restricted",
  slug: "restricted",
  logoFileId: null,
  deactivatedAt: null,
  deactivatedBy: null,
  createdAt: new Date("2026-05-01T00:00:00.000Z"),
  updatedAt: new Date("2026-05-01T00:00:00.000Z"),
};

describe("workspaceResolver", () => {
  it.each([
    ["id", { id: workspaceRow.id }],
    ["slug", { slug: workspaceRow.slug }],
  ])("returns null for an active member without workspace.view when queried by %s", async (_lookup, args) => {
    const ctx = {
      user: { id: "user-1" },
      session: { id: "session-1", userId: "user-1", expiresAt: new Date() },
      repos: {
        workspaces: {
          findById: vi.fn().mockResolvedValue(workspaceRow),
          findBySlug: vi.fn().mockResolvedValue(workspaceRow),
        },
        workspaceMemberships: {
          findActiveByUserAndWorkspace: vi.fn().mockResolvedValue({
            id: "membership-1",
            workspaceId: workspaceRow.id,
            userId: "user-1",
          }),
        },
      },
      loaders: {
        workspacePermissions: {
          load: vi.fn().mockResolvedValue(new Set(["workspace.members.view"])),
        },
      },
    };

    const result = await callWorkspaceResolver({}, args, ctx, {} as never);

    expect(result).toBeNull();
    expect(ctx.loaders.workspacePermissions.load).toHaveBeenCalledWith({
      userId: "user-1",
      workspaceId: workspaceRow.id,
    });
  });
});
