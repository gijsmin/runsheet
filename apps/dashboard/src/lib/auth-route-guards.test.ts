import { describe, expect, it } from "vitest";
import { requireAuthenticatedRoute } from "@/lib/auth-route-guards";
import type { AppBootstrapState } from "@/modules/auth/lib/app-bootstrap-state";

const location = {
  href: "/workspaces",
  pathname: "/workspaces",
  search: {},
};

describe("requireAuthenticatedRoute", () => {
  it("returns authenticated route context for protected routes", () => {
    const appBootstrap: Extract<
      AppBootstrapState,
      { status: "authenticated" }
    > = {
      status: "authenticated",
      me: {
        id: "usr_1",
        email: "alex@example.com",
        firstName: null,
        lastName: null,
        language: "EN",
        timezone: null,
        emailVerifiedAt: null,
        googleIdentity: null,
        avatar: null,
        pendingEmailChange: null,
      },
      memberships: [],
    };

    expect(
      requireAuthenticatedRoute({
        context: { appBootstrap },
        location,
      }),
    ).toEqual({ authenticatedApp: appBootstrap });
  });
});
