import { describe, expect, it } from "vitest";
import { getIndexRedirectTarget } from "@/lib/index-redirect";

describe("getIndexRedirectTarget", () => {
  it("sends unauthenticated users to login with the safe next path", () => {
    expect(
      getIndexRedirectTarget({
        isAuthenticated: false,
        memberships: [],
        lastWorkspaceSlug: null,
        next: "/invite/abc",
      }),
    ).toEqual({ kind: "login", next: "/invite/abc" });
  });

  it("sends authenticated users without memberships to workspace creation", () => {
    expect(
      getIndexRedirectTarget({
        isAuthenticated: true,
        memberships: [],
        lastWorkspaceSlug: null,
        next: null,
      }),
    ).toEqual({ kind: "workspaces-new" });
  });

  it("prefers a valid last workspace when multiple memberships exist", () => {
    expect(
      getIndexRedirectTarget({
        isAuthenticated: true,
        memberships: [
          { workspace: { slug: "north" } },
          { workspace: { slug: "south" } },
        ],
        lastWorkspaceSlug: "south",
        next: null,
      }),
    ).toEqual({ kind: "workspace-events", workspaceSlug: "south" });
  });

  it("does not redirect into a deactivated last workspace", () => {
    expect(
      getIndexRedirectTarget({
        isAuthenticated: true,
        memberships: [
          {
            workspace: {
              slug: "closed",
              deactivatedAt: "2026-05-19T12:00:00.000Z",
            },
          },
          { workspace: { slug: "active" } },
        ],
        lastWorkspaceSlug: "closed",
        next: null,
      }),
    ).toEqual({ kind: "workspace-events", workspaceSlug: "active" });
  });

  it("sends users with only deactivated workspaces to the workspace picker", () => {
    expect(
      getIndexRedirectTarget({
        isAuthenticated: true,
        memberships: [
          {
            workspace: {
              slug: "closed",
              deactivatedAt: "2026-05-19T12:00:00.000Z",
            },
          },
        ],
        lastWorkspaceSlug: "closed",
        next: null,
      }),
    ).toEqual({ kind: "workspaces" });
  });
});
