import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { events, users, workspaces } from "../schema";
import { describeRepository } from "../test/helpers/repository-db";
import type { DbClient } from "../types";

describeRepository("guestlist repositories", (ctx) => {
  it("creates, lists, batches, reorders, and counts active guestlists", async () => {
    const { workspaceId, eventId, userId } = await seedEvent(ctx.db);
    const first = await ctx.repos.guestlists.create({
      workspaceId,
      eventId,
      name: "VIP",
      slug: "vip",
      codePrefix: "VIP",
      sortOrder: 0,
      createdByUserId: userId,
      updatedByUserId: userId,
    });
    const second = await ctx.repos.guestlists.create({
      workspaceId,
      eventId,
      name: "General",
      slug: "general",
      codePrefix: "GEN",
      sortOrder: 1,
      createdByUserId: userId,
      updatedByUserId: userId,
    });

    await ctx.repos.guestlists.setStatus({
      id: second.id,
      status: "archived",
      archivedAt: new Date(),
    });

    expect(await ctx.repos.guestlists.countActiveForEvent(eventId)).toBe(1);
    expect(
      (await ctx.repos.guestlists.listByEventIds({ eventIds: [eventId] })).map(
        (row) => row.id,
      ),
    ).toEqual([first.id]);
    expect(
      await ctx.repos.guestlists.countLargestActiveForWorkspace(workspaceId),
    ).toMatchObject({ eventId, eventName: "Launch", count: 1 });

    await ctx.repos.guestlists.setStatus({
      id: second.id,
      status: "active",
      archivedAt: null,
    });
    await ctx.repos.guestlists.reorder({
      eventId,
      orderedIds: [second.id, first.id],
      updatedByUserId: userId,
    });

    expect(
      (await ctx.repos.guestlists.listActiveSiblingsForReorder(eventId)).map(
        (row) => row.id,
      ),
    ).toEqual([second.id, first.id]);
  });

  it("creates custom fields, preserves options, and reorders active siblings", async () => {
    const { workspaceId, eventId, userId } = await seedEvent(ctx.db);
    const guestlist = await ctx.repos.guestlists.create({
      workspaceId,
      eventId,
      name: "VIP",
      slug: "vip",
      codePrefix: "VIP",
      sortOrder: 0,
    });
    const first = await ctx.repos.customFields.create({
      workspaceId,
      eventId,
      guestlistId: guestlist.id,
      label: "Meal",
      key: "meal",
      type: "select",
      sortOrder: 0,
      options: [{ label: "Dinner", value: "dinner", sortOrder: 0 }],
      defaultValue: "dinner",
      createdByUserId: userId,
      updatedByUserId: userId,
    });
    const second = await ctx.repos.customFields.create({
      workspaceId,
      eventId,
      guestlistId: guestlist.id,
      label: "Notes",
      key: "notes",
      type: "text",
      sortOrder: 1,
      createdByUserId: userId,
      updatedByUserId: userId,
    });

    await ctx.repos.customFields.reorder({
      guestlistId: guestlist.id,
      orderedIds: [second.id, first.id],
      updatedByUserId: userId,
    });

    const listed = await ctx.repos.customFields.listForGuestlist({
      guestlistId: guestlist.id,
    });
    expect(listed.map((row) => row.id)).toEqual([second.id, first.id]);
    expect(listed.find((row) => row.id === first.id)?.options).toEqual([
      { label: "Dinner", value: "dinner", sortOrder: 0 },
    ]);
  });
});

const seedEvent = async (db: DbClient) => {
  const [user] = await db
    .insert(users)
    .values({ email: `u-${randomUUID()}@example.com` })
    .returning();
  const [workspace] = await db
    .insert(workspaces)
    .values({ name: "Acme", slug: `acme-${randomUUID()}` })
    .returning();
  const [event] = await db
    .insert(events)
    .values({
      workspaceId: workspace?.id ?? "",
      name: "Launch",
      slug: `launch-${randomUUID()}`,
      timezone: "UTC",
      status: "active",
      createdBy: user?.id,
      updatedBy: user?.id,
    })
    .returning();

  if (!user || !workspace || !event) throw new Error("seed failed");
  return { userId: user.id, workspaceId: workspace.id, eventId: event.id };
};
