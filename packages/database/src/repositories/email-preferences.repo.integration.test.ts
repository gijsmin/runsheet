import { expect, it } from "vitest";
import { describeRepository } from "../test/helpers/repository-db";

describeRepository("emailPreferences repository", (ctx) => {
  it("defaults missing rows to enabled for configurable types", async () => {
    const user = await ctx.repos.users.create({
      email: "preferences-default@example.com",
      firstName: "Preferences",
    });

    await expect(
      ctx.repos.emailPreferences.isEnabledForUser({
        userId: user.id,
        emailType: "system.workspace_deactivated",
      }),
    ).resolves.toBe(true);
  });

  it("upserts rows and updates updatedAt", async () => {
    const user = await ctx.repos.users.create({
      email: "preferences-upsert@example.com",
      firstName: "Preferences",
    });

    const firstUpdatedAt = new Date("2026-05-19T10:00:00.000Z");
    const secondUpdatedAt = new Date("2026-05-19T11:00:00.000Z");

    await ctx.repos.emailPreferences.upsertOne({
      userId: user.id,
      emailType: "system.workspace_deactivated",
      enabled: false,
      updatedAt: firstUpdatedAt,
    });
    const first = await ctx.repos.emailPreferences.findByUserAndType({
      userId: user.id,
      emailType: "system.workspace_deactivated",
    });

    await ctx.repos.emailPreferences.upsertOne({
      userId: user.id,
      emailType: "system.workspace_deactivated",
      enabled: true,
      updatedAt: secondUpdatedAt,
    });
    const second = await ctx.repos.emailPreferences.findByUserAndType({
      userId: user.id,
      emailType: "system.workspace_deactivated",
    });

    expect(first).toMatchObject({
      enabled: false,
      updatedAt: firstUpdatedAt,
    });
    expect(second).toMatchObject({
      enabled: true,
      updatedAt: secondUpdatedAt,
    });
  });

  it("upsertMany de-duplicates same-type entries in one batch (last value wins)", async () => {
    const user = await ctx.repos.users.create({
      email: "preferences-upsert-many@example.com",
      firstName: "Preferences",
    });

    // Two entries for the same (userId, emailType): a single ON CONFLICT batch
    // cannot affect the same row twice, so the repo must dedup before writing.
    const result = await ctx.repos.emailPreferences.upsertMany([
      {
        userId: user.id,
        emailType: "system.billing.payment_succeeded",
        enabled: false,
      },
      {
        userId: user.id,
        emailType: "system.billing.payment_succeeded",
        enabled: true,
      },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ enabled: true });
    await expect(
      ctx.repos.emailPreferences.findByUserAndType({
        userId: user.id,
        emailType: "system.billing.payment_succeeded",
      }),
    ).resolves.toMatchObject({ enabled: true });
  });
});
