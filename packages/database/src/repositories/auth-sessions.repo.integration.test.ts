import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { authSessions } from "../schema/auth-sessions";
import type { User } from "../schema/users";
import {
  describeRepository,
  type RepositoryTestContext,
} from "../test/helpers/repository-db";

const makeDate = (iso: string): Date => new Date(iso);

const createUser = (
  ctx: RepositoryTestContext,
  email = `${randomUUID()}@example.com`,
): Promise<User> => ctx.repos.users.create({ email });

const createSession = (
  ctx: RepositoryTestContext,
  args: {
    userId: string;
    id?: string;
    expiresAt?: Date;
    revokedAt?: Date | null;
    createdAt?: Date;
  },
) =>
  ctx.repos.authSessions.create({
    userId: args.userId,
    id: args.id,
    refreshTokenHash: `hash-${randomUUID()}`,
    expiresAt: args.expiresAt ?? makeDate("2026-06-01T12:00:00.000Z"),
    revokedAt: args.revokedAt,
    createdAt: args.createdAt,
  });

const readSession = async (ctx: RepositoryTestContext, id: string) => {
  const [row] = await ctx.db
    .select()
    .from(authSessions)
    .where(eq(authSessions.id, id));
  return row;
};

describeRepository("authSessions repository", (ctx) => {
  it("listActiveByUser filters revoked, expired, and other-user rows", async () => {
    const now = makeDate("2026-06-01T10:00:00.000Z");
    const user = await createUser(ctx);
    const other = await createUser(ctx);
    const active = await createSession(ctx, { userId: user.id });
    await createSession(ctx, {
      userId: user.id,
      expiresAt: makeDate("2026-06-01T09:59:59.000Z"),
    });
    await createSession(ctx, { userId: user.id, revokedAt: now });
    await createSession(ctx, { userId: other.id });

    const rows = await ctx.repos.authSessions.listActiveByUser({
      userId: user.id,
      now,
    });

    expect(rows.map((row) => row.id)).toEqual([active.id]);
  });

  it("listActiveByUser excludes sessions that expire exactly at now", async () => {
    const now = makeDate("2026-06-01T10:00:00.000Z");
    const user = await createUser(ctx);
    await createSession(ctx, { userId: user.id, expiresAt: now });

    const rows = await ctx.repos.authSessions.listActiveByUser({
      userId: user.id,
      now,
    });

    expect(rows).toHaveLength(0);
  });

  it("listActiveByUser orders by createdAt desc then id desc", async () => {
    const user = await createUser(ctx);
    const older = await createSession(ctx, {
      userId: user.id,
      id: "2ecb7390-bf53-4be1-a23d-83c4e9a8f8a1",
      createdAt: makeDate("2026-06-01T09:00:00.000Z"),
    });
    const tieLow = await createSession(ctx, {
      userId: user.id,
      id: "6f5168bd-31db-43d0-9a9e-42c631bbd8b1",
      createdAt: makeDate("2026-06-01T10:00:00.000Z"),
    });
    const tieHigh = await createSession(ctx, {
      userId: user.id,
      id: "cf93f4d1-d798-45cf-8c2b-f9dc01b4af8e",
      createdAt: makeDate("2026-06-01T10:00:00.000Z"),
    });

    const rows = await ctx.repos.authSessions.listActiveByUser({
      userId: user.id,
      now: makeDate("2026-06-01T08:00:00.000Z"),
    });

    expect(rows.map((row) => row.id)).toEqual([
      tieHigh.id,
      tieLow.id,
      older.id,
    ]);
  });

  it("listActiveByUser caps results at 25", async () => {
    const user = await createUser(ctx);
    for (let index = 0; index < 30; index += 1) {
      await createSession(ctx, {
        userId: user.id,
        createdAt: makeDate(
          `2026-06-01T10:${String(index).padStart(2, "0")}:00.000Z`,
        ),
      });
    }

    const rows = await ctx.repos.authSessions.listActiveByUser({
      userId: user.id,
      now: makeDate("2026-06-01T08:00:00.000Z"),
    });

    expect(rows).toHaveLength(25);
  });

  it("revokeByIdForUser returns null for another user's session and leaves it active", async () => {
    const user = await createUser(ctx);
    const other = await createUser(ctx);
    const otherSession = await createSession(ctx, { userId: other.id });

    const result = await ctx.repos.authSessions.revokeByIdForUser({
      id: otherSession.id,
      userId: user.id,
      now: makeDate("2026-06-01T10:00:00.000Z"),
    });

    expect(result).toBeNull();
    expect((await readSession(ctx, otherSession.id))?.revokedAt).toBeNull();
  });

  it("revokeByIdForUser returns null for already-revoked sessions", async () => {
    const user = await createUser(ctx);
    const revokedAt = makeDate("2026-06-01T09:00:00.000Z");
    const session = await createSession(ctx, { userId: user.id, revokedAt });

    const result = await ctx.repos.authSessions.revokeByIdForUser({
      id: session.id,
      userId: user.id,
      now: makeDate("2026-06-01T10:00:00.000Z"),
    });

    expect(result).toBeNull();
    expect((await readSession(ctx, session.id))?.revokedAt?.getTime()).toBe(
      revokedAt.getTime(),
    );
  });

  it("revokeByIdForUser returns null for expired sessions and leaves them unchanged", async () => {
    const user = await createUser(ctx);
    const expiresAt = makeDate("2026-06-01T09:00:00.000Z");
    const session = await createSession(ctx, { userId: user.id, expiresAt });

    const result = await ctx.repos.authSessions.revokeByIdForUser({
      id: session.id,
      userId: user.id,
      now: makeDate("2026-06-01T10:00:00.000Z"),
    });

    const after = await readSession(ctx, session.id);
    expect(result).toBeNull();
    expect(after?.expiresAt.getTime()).toBe(expiresAt.getTime());
    expect(after?.revokedAt).toBeNull();
  });

  it("revokeByIdForUser returns the row on success and stamps now", async () => {
    const user = await createUser(ctx);
    const session = await createSession(ctx, { userId: user.id });
    const now = makeDate("2026-06-01T10:00:00.000Z");

    const result = await ctx.repos.authSessions.revokeByIdForUser({
      id: session.id,
      userId: user.id,
      now,
    });

    expect(result?.id).toBe(session.id);
    expect(result?.revokedAt?.getTime()).toBe(now.getTime());
    expect(result?.updatedAt.getTime()).toBe(now.getTime());
  });

  it("revokeAllForUserExceptSession preserves the named session and skips revoked or expired rows", async () => {
    const user = await createUser(ctx);
    const current = await createSession(ctx, { userId: user.id });
    const otherActive = await createSession(ctx, { userId: user.id });
    const alreadyRevoked = await createSession(ctx, {
      userId: user.id,
      revokedAt: makeDate("2026-06-01T09:00:00.000Z"),
    });
    const expired = await createSession(ctx, {
      userId: user.id,
      expiresAt: makeDate("2026-06-01T09:00:00.000Z"),
    });

    const count = await ctx.repos.authSessions.revokeAllForUserExceptSession({
      userId: user.id,
      sessionId: current.id,
      now: makeDate("2026-06-01T10:00:00.000Z"),
    });

    expect(count).toBe(1);
    expect((await readSession(ctx, current.id))?.revokedAt).toBeNull();
    expect((await readSession(ctx, otherActive.id))?.revokedAt).not.toBeNull();
    expect(
      (await readSession(ctx, alreadyRevoked.id))?.revokedAt?.getTime(),
    ).toBe(makeDate("2026-06-01T09:00:00.000Z").getTime());
    expect((await readSession(ctx, expired.id))?.revokedAt).toBeNull();
  });

  it("revokeAllForUserExceptSession does not touch other users", async () => {
    const user = await createUser(ctx);
    const other = await createUser(ctx);
    const current = await createSession(ctx, { userId: user.id });
    await createSession(ctx, { userId: user.id });
    const otherSession = await createSession(ctx, { userId: other.id });

    await ctx.repos.authSessions.revokeAllForUserExceptSession({
      userId: user.id,
      sessionId: current.id,
      now: makeDate("2026-06-01T10:00:00.000Z"),
    });

    expect((await readSession(ctx, otherSession.id))?.revokedAt).toBeNull();
  });
});
