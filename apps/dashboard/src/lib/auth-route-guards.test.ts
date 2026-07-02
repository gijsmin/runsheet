import { describe, expect, it } from "vitest";
import {
  redirectAuthenticatedAuthRoute,
  requireAuthenticatedRoute,
} from "@/lib/auth-route-guards";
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

  it("redirects unauthenticated viewers to login with a safe next path", () => {
    let thrown: unknown;
    try {
      requireAuthenticatedRoute({
        context: { appBootstrap: { status: "unauthenticated" } },
        location,
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toMatchObject({
      options: { href: "/login?next=%2Fworkspaces", replace: true },
    });
  });
});

describe("redirectAuthenticatedAuthRoute", () => {
  it("redirects authenticated viewers away from auth forms to the safe next", () => {
    const appBootstrap = authenticatedBootstrap("2026-06-18T00:00:00.000Z");

    let thrown: unknown;
    try {
      redirectAuthenticatedAuthRoute({
        context: { appBootstrap },
        location: {
          href: "/login?next=/workspaces",
          pathname: "/login",
          search: { next: "/workspaces" },
        },
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toMatchObject({
      options: { href: "/workspaces", replace: true },
    });
  });

  it("ignores unsafe next values and falls back to home", () => {
    const appBootstrap = authenticatedBootstrap("2026-06-18T00:00:00.000Z");

    let thrown: unknown;
    try {
      redirectAuthenticatedAuthRoute({
        context: { appBootstrap },
        location: {
          href: "/login",
          pathname: "/login",
          search: { next: "https://evil.test/x" },
        },
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toMatchObject({ options: { href: "/", replace: true } });
  });

  it("does nothing off auth-form paths or for unauthenticated viewers", () => {
    expect(
      redirectAuthenticatedAuthRoute({
        context: {
          appBootstrap: authenticatedBootstrap("2026-06-18T00:00:00.000Z"),
        },
        location: { href: "/invite/abc", pathname: "/invite/abc", search: {} },
      }),
    ).toBeUndefined();
    expect(
      redirectAuthenticatedAuthRoute({
        context: { appBootstrap: { status: "unauthenticated" } },
        location: { href: "/login", pathname: "/login", search: {} },
      }),
    ).toBeUndefined();
  });
});
