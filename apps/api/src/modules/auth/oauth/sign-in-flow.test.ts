import type { OAuthState } from "@runsheet/database";
import type { FastifyBaseLogger, FastifyRequest } from "fastify";
import { describe, expect, it, vi } from "vitest";
import type { AppContext } from "@/app/app-context";
import { issueSession } from "../helpers/sessions";
import { runGoogleOAuthSignInFlow } from "./sign-in-flow";

vi.mock("../helpers/sessions", () => ({
  issueSession: vi.fn(),
}));

describe("runGoogleOAuthSignInFlow", () => {
  it("issues a session and uses the state redirect for an existing Google identity", async () => {
    const session = {
      raw: "refresh.raw",
      expiresAt: new Date("2026-05-20T10:00:00.000Z"),
      sessionId: "session_1",
    };
    vi.mocked(issueSession).mockResolvedValue(session);
    const markEmailVerifiedIfNull = vi.fn();
    const repos = { users: { markEmailVerifiedIfNull } };
    const appContext = {
      repos: {
        authIdentities: {
          findProviderAccountWithUser: vi.fn().mockResolvedValue({
            user: { id: "user_1", emailVerifiedAt: new Date() },
          }),
        },
      },
      db: {
        transaction: vi.fn((callback) => callback({ repos })),
      },
    } as unknown as AppContext;
    const logger = { info: vi.fn() } as unknown as FastifyBaseLogger;

    await expect(
      runGoogleOAuthSignInFlow({
        appContext,
        request: { id: "req_1" } as FastifyRequest,
        logger,
        stateRow: {
          intent: "sign_in",
          redirectPath: "/workspaces/acme",
        } as OAuthState,
        claims: {
          sub: "google-sub",
          email: "alex@example.com",
          emailVerified: true,
          nonce: "nonce_1",
          picture: null,
        },
      }),
    ).resolves.toMatchObject({
      userId: "user_1",
      providerAccountId: "google-sub",
      redirectPath: "/workspaces/acme",
      session,
      avatar: null,
    });
    expect(issueSession).toHaveBeenCalledWith(repos, "user_1", {
      id: "req_1",
    });
    expect(markEmailVerifiedIfNull).not.toHaveBeenCalled();
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        event: "auth.oauth_sign_in_succeeded",
        user_id: "user_1",
        intent: "sign_in",
      }),
    );
  });

  it("initializes email_verified_at for a legacy unverified Google identity", async () => {
    const session = {
      raw: "refresh.raw",
      expiresAt: new Date("2026-05-20T10:00:00.000Z"),
      sessionId: "session_1",
    };
    vi.mocked(issueSession).mockResolvedValue(session);
    const markEmailVerifiedIfNull = vi.fn();
    const repos = { users: { markEmailVerifiedIfNull } };
    const appContext = {
      repos: {
        authIdentities: {
          findProviderAccountWithUser: vi.fn().mockResolvedValue({
            user: { id: "user_1", emailVerifiedAt: null },
          }),
        },
      },
      db: {
        transaction: vi.fn((callback) => callback({ repos })),
      },
    } as unknown as AppContext;
    const logger = { info: vi.fn() } as unknown as FastifyBaseLogger;

    await runGoogleOAuthSignInFlow({
      appContext,
      request: { id: "req_1" } as FastifyRequest,
      logger,
      stateRow: { intent: "sign_in", redirectPath: null } as OAuthState,
      claims: {
        sub: "google-sub",
        email: "alex@example.com",
        emailVerified: true,
        nonce: "nonce_1",
        picture: null,
      },
    });

    expect(markEmailVerifiedIfNull).toHaveBeenCalledWith({
      userId: "user_1",
      verifiedAt: expect.any(Date),
    });
  });
});
