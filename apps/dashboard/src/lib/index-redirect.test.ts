import { describe, expect, it } from "vitest";
import { getIndexRedirectTarget } from "@/lib/index-redirect";

describe("getIndexRedirectTarget", () => {
  it("sends unauthenticated users to login with the safe next path", () => {
    expect(
      getIndexRedirectTarget({
        isAuthenticated: false,
        memberships: [],
        next: "/invite/abc",
      }),
    ).toEqual({ kind: "login", next: "/invite/abc" });
  });

  it("sends authenticated users without memberships to workspace creation", () => {
    expect(
      getIndexRedirectTarget({
        isAuthenticated: true,
        memberships: [],
        next: null,
      }),
    ).toEqual({ kind: "workspaces-new" });
  });

  it("uses the workspace picker when multiple active memberships exist", () => {
    expect(
      getIndexRedirectTarget({
        isAuthenticated: true,
        memberships: [
          { workspace: { slug: "north" } },
          { workspace: { slug: "south" } },
        ],
        next: null,
      }),
    ).toEqual({ kind: "workspaces" });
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
        next: null,
      }),
    ).toEqual({ kind: "workspaces" });
  });
});
