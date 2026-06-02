import type { OAuthState } from "@runsheet/database";
import type { FastifyBaseLogger, FastifyRequest } from "fastify";
import { describe, expect, it, vi } from "vitest";
import type { AppContext } from "@/app/app-context";
import { type CurrentAuth, runGoogleOAuthLinkFlow } from "./link-flow";

describe("runGoogleOAuthLinkFlow", () => {
  it("returns a link success result without relinking an already connected account", async () => {
    const appContext = {
      repos: {
        authIdentities: {
          findProviderAccountWithUser: vi.fn().mockResolvedValue({
            user: { id: "user_1" },
          }),
          findByUserAndProvider: vi.fn().mockResolvedValue({
            providerAccountId: "google-sub",
          }),
        },
      },
    } as unknown as AppContext;

    await expect(
      runGoogleOAuthLinkFlow({
        appContext,
        request: { id: "req_1" } as FastifyRequest,
        logger: { info: vi.fn() } as unknown as FastifyBaseLogger,
        stateRow: {
          intent: "link",
          userId: "user_1",
          redirectPath: "/account?google=linked",
        } as OAuthState,
        claims: {
          sub: "google-sub",
          email: "alex@example.com",
          emailVerified: true,
          nonce: "nonce_1",
          picture: "https://lh3.googleusercontent.com/avatar",
        },
        currentAuth: {
          user: { id: "user_1", email: "alex@example.com" },
          session: { id: "session_1" },
        } as CurrentAuth,
      }),
    ).resolves.toEqual({
      userId: "user_1",
      providerAccountId: "google-sub",
      redirectPath: "/account?google=linked",
      session: null,
      avatar: null,
    });
  });
});
