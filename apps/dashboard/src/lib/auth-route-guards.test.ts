import { describe, expect, it } from "vitest";
import { requireAuthenticatedRoute } from "@/lib/auth-route-guards";
import type { AppBootstrapState } from "@/modules/auth/lib/app-bootstrap-state";

const location = {
  href: "/workspaces",
  pathname: "/workspaces",
  search: {},
};

const authenticatedBootstrap = (
  emailVerifiedAt: string | null,
): Extract<AppBootstrapState, { status: "authenticated" }> => ({
  status: "authenticated",
  me: {
    id: "usr_1",
    email: "alex@example.com",
    firstName: null,
    lastName: null,
    language: "EN",
    timezone: null,
    emailVerifiedAt,
    googleIdentity: null,
    avatar: null,
    pendingEmailChange: null,
  },
  memberships: [],
});

describe("requireAuthenticatedRoute", () => {
  it("returns authenticated route context for verified viewers", () => {
    const appBootstrap = authenticatedBootstrap("2026-06-18T00:00:00.000Z");

    expect(
      requireAuthenticatedRoute({
        context: { appBootstrap },
        location,
      }),
    ).toEqual({ authenticatedApp: appBootstrap });
  });

  it("redirects authenticated viewers with an unverified email to the verify screen", () => {
    const appBootstrap = authenticatedBootstrap(null);

    let thrown: unknown;
    try {
      requireAuthenticatedRoute({ context: { appBootstrap }, location });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toMatchObject({
      options: { href: "/verify-email-required" },
    });
  });
});
