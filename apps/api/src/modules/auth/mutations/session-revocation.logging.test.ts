import { randomUUID } from "node:crypto";
import { logger } from "@runsheet/observability";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { revokeAllOtherSessionsResolver } from "./revoke-all-other-sessions";
import { revokeSessionResolver } from "./revoke-session";

vi.mock("@runsheet/observability", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@runsheet/observability")>()),
  logger: {
    info: vi.fn(),
  },
}));

const callRevokeSession = revokeSessionResolver as unknown as (
  parent: unknown,
  args: { sessionId: string },
  ctx: ReturnType<typeof createCtx>,
  info: never,
) => Promise<unknown>;

const callRevokeAllOtherSessions =
  revokeAllOtherSessionsResolver as unknown as (
    parent: unknown,
    args: Record<string, never>,
    ctx: ReturnType<typeof createCtx>,
    info: never,
  ) => Promise<unknown>;

const createCtx = () => {
  const userId = randomUUID();
  const currentSessionId = randomUUID();
  return {
    user: { id: userId },
    session: {
      id: currentSessionId,
      userId,
      expiresAt: new Date("2026-06-01T12:00:00.000Z"),
    },
    reply: { clearCookie: vi.fn() },
    repos: {
      authSessions: {
        revokeByIdForUser: vi.fn(),
        revokeAllForUserExceptSession: vi.fn(),
      },
    },
  };
};

const expectNoSensitiveSessionFields = (payload: unknown): void => {
  const serialized = JSON.stringify(payload);
  expect(serialized).not.toContain("sessionId");
  expect(serialized).not.toContain("userAgent");
  expect(serialized).not.toContain("ipAddress");
};

describe("session revocation logging", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("logs invalid revokeSession input without session metadata", async () => {
    const ctx = createCtx();

    await expect(
      callRevokeSession({}, { sessionId: "not-a-uuid" }, ctx, {} as never),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });

    const payload = vi.mocked(logger.info).mock.calls[0]?.[0];
    expect(payload).toEqual({
      event: "auth.session_revoke_failed",
      actorUserId: ctx.user.id,
      reason: "invalid_input",
      ok: false,
      msg: "auth.session_revoke_failed",
    });
    expectNoSensitiveSessionFields(payload);
  });

  it("logs not-found revokeSession failures without the requested session id", async () => {
    const ctx = createCtx();
    ctx.repos.authSessions.revokeByIdForUser.mockResolvedValue(null);

    await expect(
      callRevokeSession({}, { sessionId: randomUUID() }, ctx, {} as never),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    const payload = vi.mocked(logger.info).mock.calls[0]?.[0];
    expect(payload).toEqual({
      event: "auth.session_revoke_failed",
      actorUserId: ctx.user.id,
      reason: "not_found",
      ok: false,
      msg: "auth.session_revoke_failed",
    });
    expectNoSensitiveSessionFields(payload);
  });

  it("logs successful revokeSession without session metadata", async () => {
    const ctx = createCtx();
    ctx.repos.authSessions.revokeByIdForUser.mockResolvedValue({
      id: randomUUID(),
      userId: ctx.user.id,
      refreshTokenHash: "secret-hash",
      expiresAt: new Date("2026-06-01T12:00:00.000Z"),
      revokedAt: new Date("2026-06-01T10:00:00.000Z"),
      userAgent: "Browser/1.0",
      ipAddress: "203.0.113.42",
      createdAt: new Date("2026-06-01T09:00:00.000Z"),
      updatedAt: new Date("2026-06-01T10:00:00.000Z"),
    });

    await callRevokeSession({}, { sessionId: randomUUID() }, ctx, {} as never);

    const payload = vi.mocked(logger.info).mock.calls[0]?.[0];
    expect(payload).toEqual({
      event: "auth.session_revoked",
      actorUserId: ctx.user.id,
      isCurrent: false,
      ok: true,
      msg: "auth.session_revoked",
    });
    expectNoSensitiveSessionFields(payload);
  });

  it("logs successful revokeAllOtherSessions without session metadata", async () => {
    const ctx = createCtx();
    ctx.repos.authSessions.revokeAllForUserExceptSession.mockResolvedValue(2);

    await callRevokeAllOtherSessions({}, {}, ctx, {} as never);

    const payload = vi.mocked(logger.info).mock.calls[0]?.[0];
    expect(payload).toEqual({
      event: "auth.sessions_revoked_others",
      actorUserId: ctx.user.id,
      revokedCount: 2,
      ok: true,
      msg: "auth.sessions_revoked_others",
    });
    expectNoSensitiveSessionFields(payload);
  });

  it("logs failed revokeAllOtherSessions without session metadata", async () => {
    const ctx = createCtx();
    const error = new Error("database unavailable");
    ctx.repos.authSessions.revokeAllForUserExceptSession.mockRejectedValue(
      error,
    );

    await expect(
      callRevokeAllOtherSessions({}, {}, ctx, {} as never),
    ).rejects.toBe(error);

    const payload = vi.mocked(logger.info).mock.calls[0]?.[0];
    expect(payload).toEqual({
      event: "auth.sessions_revoke_others_failed",
      actorUserId: ctx.user.id,
      reason: "repository_error",
      ok: false,
      msg: "auth.sessions_revoke_others_failed",
    });
    expectNoSensitiveSessionFields(payload);
  });
});
