import { describe, expect, it } from "vitest";
import { createAppRouter } from "@/app/router";
import type { AppBootstrapState } from "@/modules/auth/api/use-app-bootstrap";

describe("createAppRouter", () => {
  it("seeds the initial router context with the provided bootstrap state", () => {
    const appBootstrap: AppBootstrapState = {
      status: "authenticated",
      me: {
        id: "usr_1",
        email: "admin@example.com",
        firstName: "Ada",
        lastName: "Lovelace",
        language: "EN",
        timezone: null,
        emailVerifiedAt: null,
        googleIdentity: null,
        avatar: null,
        pendingEmailChange: null,
      },
      memberships: [],
    };

    const router = createAppRouter(appBootstrap);

    expect(router.options.context.appBootstrap).toBe(appBootstrap);
  });
});
