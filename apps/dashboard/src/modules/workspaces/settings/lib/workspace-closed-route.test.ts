import { describe, expect, it } from "vitest";
import { getWorkspaceClosedRouteDecision } from "@/modules/workspaces/settings/lib/workspace-closed-route";

const membership = (args: {
  id: string;
  slug: string;
  deactivatedAt?: string | null;
  roleKey?: string | null;
}) => ({
  id: args.id,
  workspace: {
    id: `workspace-${args.id}`,
    name: args.slug,
    slug: args.slug,
    deactivatedAt: args.deactivatedAt ?? null,
  },
  role: { key: args.roleKey ?? "owner" },
});

describe("getWorkspaceClosedRouteDecision", () => {
  it("renders the restore page for the Owner of a deactivated workspace", () => {
    expect(
      getWorkspaceClosedRouteDecision(
        [
          membership({
            id: "1",
            slug: "closed",
            deactivatedAt: "2026-05-19T12:00:00.000Z",
          }),
        ],
        "closed",
      ),
    ).toEqual({ kind: "restore-page", workspaceId: "workspace-1" });
  });

  it("returns not found for active workspaces on the closed route", () => {
    expect(
      getWorkspaceClosedRouteDecision(
        [membership({ id: "1", slug: "active" })],
        "active",
      ),
    ).toEqual({ kind: "not-found" });
  });

  it("returns not found for non-Owner deactivated memberships", () => {
    expect(
      getWorkspaceClosedRouteDecision(
        [
          membership({
            id: "1",
            slug: "closed",
            deactivatedAt: "2026-05-19T12:00:00.000Z",
            roleKey: "viewer",
          }),
        ],
        "closed",
      ),
    ).toEqual({ kind: "not-found" });
  });
});
