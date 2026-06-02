import type { OAuthState } from "@runsheet/database";
import type { FastifyBaseLogger, FastifyRequest } from "fastify";
import { describe, expect, it, vi } from "vitest";
import type { AppContext } from "@/app/app-context";
import { acceptWorkspaceInvitationForUser } from "@/modules/invitations/helpers/accept-workspace-invitation";
import { issueSession } from "../helpers/sessions";
import { runGoogleOAuthInvitationAcceptFlow } from "./invitation-accept-flow";

vi.mock("@/modules/invitations/helpers/accept-workspace-invitation", () => ({
  acceptWorkspaceInvitationForUser: vi.fn(),
  assertWorkspaceInvitationCanBeAccepted: vi.fn(),
}));

vi.mock("../helpers/sessions", () => ({
  issueSession: vi.fn(),
}));

describe("runGoogleOAuthInvitationAcceptFlow", () => {
  it("accepts the invitation and issues a session for an existing Google identity", async () => {
    const invitation = {
      id: "inv_1",
      email: "alex@example.com",
    };
    const session = {
      raw: "refresh.raw",
      expiresAt: new Date("2026-05-20T10:00:00.000Z"),
      sessionId: "session_1",
    };
    vi.mocked(acceptWorkspaceInvitationForUser).mockResolvedValue({
      status: "accepted",
    } as never);
    vi.mocked(issueSession).mockResolvedValue(session);
    const repos = {};
    const appContext = {
      repos: {
        workspaceInvitations: {
          findByTokenHash: vi.fn().mockResolvedValue(invitation),
        },
        authIdentities: {
          findProviderAccountWithUser: vi.fn().mockResolvedValue({
            user: { id: "user_1", email: "alex@example.com" },
          }),
        },
      },
      db: {
        transaction: vi.fn((callback) => callback({ repos })),
      },
    } as unknown as AppContext;

    await expect(
      runGoogleOAuthInvitationAcceptFlow({
        appContext,
        request: { id: "req_1" } as FastifyRequest,
        logger: { info: vi.fn() } as unknown as FastifyBaseLogger,
        stateRow: {
          intent: "invitation_accept",
          invitationTokenHash: "token_hash",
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
    expect(acceptWorkspaceInvitationForUser).toHaveBeenCalledWith(
      repos,
      expect.objectContaining({
        invitation,
        userId: "user_1",
        actorUserId: "user_1",
      }),
    );
  });
});
