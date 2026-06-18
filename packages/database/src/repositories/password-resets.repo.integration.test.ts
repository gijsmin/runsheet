import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import type { User } from "../schema/users";
import {
  describeRepository,
  type RepositoryTestContext,
} from "../test/helpers/repository-db";
import { createRepositories } from ".";

const createUser = (
  ctx: RepositoryTestContext,
  email = `${randomUUID()}@example.com`,
): Promise<User> => ctx.repos.users.create({ email });

/** 24-char token hash (matches the `varchar(24)` column). */
const tokenHash = (): string => randomUUID().replace(/-/g, "").slice(0, 24);

const future = new Date("2026-06-01T12:00:00.000Z");
const past = new Date("2020-01-01T00:00:00.000Z");

describeRepository("passwordResets repository", (ctx) => {
  it("creates a reset row and reads it back by token hash", async () => {
    const user = await createUser(ctx);
    const hash = tokenHash();
    const row = await ctx.repos.passwordResets.create({
      userId: user.id,
      tokenHash: hash,
      ipAddress: "203.0.113.4",
      expiresAt: future,
    });

    expect(row.id).toBeTruthy();
    expect(row.userId).toBe(user.id);
    expect(row.tokenHash).toBe(hash);
    expect(row.consumedAt).toBeNull();
    expect(row.supersededAt).toBeNull();
    expect(row.createdAt).toBeInstanceOf(Date);

    const found = await ctx.repos.passwordResets.findByTokenHash(hash);
    expect(found?.id).toBe(row.id);
    expect(
      await ctx.repos.passwordResets.findByTokenHash(tokenHash()),
    ).toBeNull();
  });

  it("supersedes active rows and leaves used/superseded rows untouched", async () => {
    const user = await createUser(ctx);
    // A used row (no longer active) must not be re-superseded.
    const used = await ctx.repos.passwordResets.create({
      userId: user.id,
      tokenHash: tokenHash(),
      expiresAt: future,
    });
    await ctx.repos.passwordResets.markConsumedIfValidByTokenHash({
      tokenHash: used.tokenHash,
      consumedAt: new Date("2026-05-30T00:00:00.000Z"),
    });
    // A second active row exists (the partial unique index only covers active rows).
    const active = await ctx.repos.passwordResets.create({
      userId: user.id,
      tokenHash: tokenHash(),
      expiresAt: future,
    });

    const count = await ctx.repos.passwordResets.supersedeActiveForUser({
      userId: user.id,
      supersededAt: new Date("2026-05-31T00:00:00.000Z"),
    });
    expect(count).toBe(1);

    const supersededActive = await ctx.repos.passwordResets.findByTokenHash(
      active.tokenHash,
    );
    expect(supersededActive?.supersededAt).not.toBeNull();
    const stillUsed = await ctx.repos.passwordResets.findByTokenHash(
      used.tokenHash,
    );
    expect(stillUsed?.consumedAt).not.toBeNull();
    expect(stillUsed?.supersededAt).toBeNull();

    // No active rows remain, so a second sweep supersedes nothing.
    expect(
      await ctx.repos.passwordResets.supersedeActiveForUser({
        userId: user.id,
        supersededAt: new Date("2026-06-01T00:00:00.000Z"),
      }),
    ).toBe(0);
  });

  it("marks a valid row used and returns it", async () => {
    const user = await createUser(ctx);
    const row = await ctx.repos.passwordResets.create({
      userId: user.id,
      tokenHash: tokenHash(),
      expiresAt: future,
    });

    const used = await ctx.repos.passwordResets.markConsumedIfValidByTokenHash({
      tokenHash: row.tokenHash,
      consumedAt: new Date("2026-05-30T00:00:00.000Z"),
    });
    expect(used?.id).toBe(row.id);
    expect(used?.consumedAt).not.toBeNull();
  });

  it("does not mark an already-used row used again (single-use, no double-consume)", async () => {
    const user = await createUser(ctx);
    const row = await ctx.repos.passwordResets.create({
      userId: user.id,
      tokenHash: tokenHash(),
      expiresAt: future,
    });
    const first = await ctx.repos.passwordResets.markConsumedIfValidByTokenHash(
      {
        tokenHash: row.tokenHash,
        consumedAt: new Date("2026-05-30T00:00:00.000Z"),
      },
    );
    const second =
      await ctx.repos.passwordResets.markConsumedIfValidByTokenHash({
        tokenHash: row.tokenHash,
        consumedAt: new Date("2026-05-30T00:01:00.000Z"),
      });
    expect(first).not.toBeNull();
    expect(second).toBeNull();
  });

  it("does not mark a superseded row used", async () => {
    const user = await createUser(ctx);
    const row = await ctx.repos.passwordResets.create({
      userId: user.id,
      tokenHash: tokenHash(),
      expiresAt: future,
    });
    await ctx.repos.passwordResets.supersedeActiveForUser({
      userId: user.id,
      supersededAt: new Date("2026-05-29T00:00:00.000Z"),
    });

    expect(
      await ctx.repos.passwordResets.markConsumedIfValidByTokenHash({
        tokenHash: row.tokenHash,
        consumedAt: new Date("2026-05-30T00:00:00.000Z"),
      }),
    ).toBeNull();
  });

  it("does not mark an expired row used (expiresAt <= now)", async () => {
    const user = await createUser(ctx);
    const row = await ctx.repos.passwordResets.create({
      userId: user.id,
      tokenHash: tokenHash(),
      expiresAt: past,
    });

    expect(
      await ctx.repos.passwordResets.markConsumedIfValidByTokenHash({
        tokenHash: row.tokenHash,
        consumedAt: new Date("2026-05-30T00:00:00.000Z"),
      }),
    ).toBeNull();
  });

  it("returns null when marking an unknown token hash used", async () => {
    expect(
      await ctx.repos.passwordResets.markConsumedIfValidByTokenHash({
        tokenHash: tokenHash(),
        consumedAt: future,
      }),
    ).toBeNull();
  });

  it("rejects a duplicate token hash (unique index)", async () => {
    const userA = await createUser(ctx);
    const userB = await createUser(ctx);
    const hash = tokenHash();
    await ctx.repos.passwordResets.create({
      userId: userA.id,
      tokenHash: hash,
      expiresAt: future,
    });

    await expect(
      ctx.repos.passwordResets.create({
        userId: userB.id,
        tokenHash: hash,
        expiresAt: future,
      }),
    ).rejects.toThrow();
  });

  it("rejects a second active reset for the same user (one-active partial unique index)", async () => {
    const user = await createUser(ctx);
    await ctx.repos.passwordResets.create({
      userId: user.id,
      tokenHash: tokenHash(),
      expiresAt: future,
    });

    await expect(
      ctx.repos.passwordResets.create({
        userId: user.id,
        tokenHash: tokenHash(),
        expiresAt: future,
      }),
    ).rejects.toThrow();
  });

  it("rejects a row that is both used and superseded (check constraint)", async () => {
    const user = await createUser(ctx);
    await expect(
      ctx.repos.passwordResets.create({
        userId: user.id,
        tokenHash: tokenHash(),
        expiresAt: future,
        consumedAt: future,
        supersededAt: future,
      }),
    ).rejects.toThrow();
  });

  it("lockUserResetRows runs the FOR UPDATE lock inside a transaction without error", async () => {
    const user = await createUser(ctx);
    await ctx.repos.passwordResets.create({
      userId: user.id,
      tokenHash: tokenHash(),
      expiresAt: future,
    });
    await expect(
      ctx.db.transaction((tx) =>
        createRepositories(tx).passwordResets.lockUserResetRows(user.id),
      ),
    ).resolves.toBeUndefined();
  });
});
