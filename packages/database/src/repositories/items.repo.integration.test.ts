import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import {
  eventDates,
  events,
  guestlists,
  itemDateLimits,
  items,
  users,
  workspaces,
} from "../schema";
import { describeRepository } from "../test/helpers/repository-db";
import type { DbClient } from "../types";
import { createRepositories } from ".";

describeRepository("items repositories", (ctx) => {
  it("creates event-owned items, appends by max active sort order, and preserves gaps", async () => {
    const seed = await seedEvent(ctx.db);

    const first = await createItem(ctx, seed, { name: "VIP wristband" });
    const second = await createItem(ctx, seed, { name: "Crew shirt" });

    expect(first).toMatchObject({ eventId: seed.eventId, sortOrder: 0 });
    expect(second).toMatchObject({ eventId: seed.eventId, sortOrder: 1 });

    await ctx.repos.items.update(first.id, { name: "VIP pass" });
    expect(
      (await ctx.repos.items.listForEvent({ eventId: seed.eventId })).map(
        (row) => [row.name, row.sortOrder],
      ),
    ).toEqual([
      ["VIP pass", 0],
      ["Crew shirt", 1],
    ]);

    await ctx.repos.items.archive({
      id: first.id,
      updatedByUserId: seed.userId,
    });
    expect(await ctx.repos.items.countForEvent(seed.eventId)).toBe(1);
    expect(
      (await ctx.repos.items.listForEvent({ eventId: seed.eventId })).map(
        (row) => [row.id, row.sortOrder],
      ),
    ).toEqual([[second.id, 1]]);

    const third = await createItem(ctx, seed, { name: "Meal voucher" });
    expect(third.sortOrder).toBe(2);

    const restored = await ctx.repos.items.restore({
      id: first.id,
      updatedByUserId: seed.userId,
    });
    expect(restored.sortOrder).toBe(3);
    expect(
      (await ctx.repos.items.listActiveSiblingsForReorder(seed.eventId)).map(
        (row) => row.id,
      ),
    ).toEqual([second.id, third.id, first.id]);
  });

  it("enforces per-event case-folded names and nullable positive quantity limits", async () => {
    const seed = await seedEvent(ctx.db);
    const otherEvent = await seedEvent(ctx.db, {
      workspaceId: seed.workspaceId,
    });

    const limited = await createItem(ctx, seed, {
      name: "Parking pass",
      quantityLimit: 50,
    });
    const unlimited = await createItem(ctx, seed, {
      name: "Crew shirt",
      quantityLimit: null,
    });

    expect(limited.quantityLimit).toBe(50);
    expect(unlimited.quantityLimit).toBeNull();
    await expect(
      createItem(ctx, seed, { name: "parking PASS" }),
    ).rejects.toThrow();
    await expect(
      createItem(ctx, otherEvent, { name: "Parking pass" }),
    ).resolves.toMatchObject({ eventId: otherEvent.eventId });
    await expect(
      createItem(ctx, seed, { name: "Broken limit", quantityLimit: 0 }),
    ).rejects.toThrow();

    const byEvents = await ctx.repos.items.listByEventIds({
      eventIds: [seed.eventId, otherEvent.eventId],
    });
    expect(byEvents.map((row) => row.eventId)).toContain(seed.eventId);
    expect(byEvents.map((row) => row.eventId)).toContain(otherEvent.eventId);
  });

  it("reorders the exact active set and rejects missing, extra, duplicate, archived, deleted, and cross-event ids", async () => {
    const seed = await seedEvent(ctx.db);
    const otherEvent = await seedEvent(ctx.db, {
      workspaceId: seed.workspaceId,
    });
    const first = await createItem(ctx, seed, { name: "First" });
    const second = await createItem(ctx, seed, { name: "Second" });
    const third = await createItem(ctx, seed, { name: "Third" });
    const foreign = await createItem(ctx, otherEvent, { name: "Foreign" });

    await expect(
      ctx.repos.items.reorder({
        eventId: seed.eventId,
        orderedIds: [third.id, first.id, second.id],
        updatedByUserId: seed.userId,
      }),
    ).resolves.toEqual([
      expect.objectContaining({ id: third.id, sortOrder: 0 }),
      expect.objectContaining({ id: first.id, sortOrder: 1 }),
      expect.objectContaining({ id: second.id, sortOrder: 2 }),
    ]);

    const beforeNoOp = await ctx.repos.items.listActiveSiblingsForReorder(
      seed.eventId,
    );
    const noOp = await ctx.repos.items.reorder({
      eventId: seed.eventId,
      orderedIds: [third.id, first.id, second.id],
      updatedByUserId: seed.userId,
    });
    expect(noOp.map((row) => row.updatedAt.getTime())).toEqual(
      beforeNoOp.map((row) => row.updatedAt.getTime()),
    );

    await expect(
      ctx.repos.items.reorder({
        eventId: seed.eventId,
        orderedIds: [third.id, first.id],
      }),
    ).rejects.toThrow(/match active item ids/);
    await expect(
      ctx.repos.items.reorder({
        eventId: seed.eventId,
        orderedIds: [third.id, first.id, second.id, foreign.id],
      }),
    ).rejects.toThrow(/match active item ids/);
    await expect(
      ctx.repos.items.reorder({
        eventId: seed.eventId,
        orderedIds: [third.id, first.id, first.id],
      }),
    ).rejects.toThrow(/match active item ids/);

    await ctx.repos.items.archive({ id: second.id });
    await expect(
      ctx.repos.items.reorder({
        eventId: seed.eventId,
        orderedIds: [third.id, first.id, second.id],
      }),
    ).rejects.toThrow(/match active item ids/);

    await ctx.db
      .update(items)
      .set({ deletedAt: new Date() })
      .where(eq(items.id, first.id));
    await expect(
      ctx.repos.items.reorder({
        eventId: seed.eventId,
        orderedIds: [third.id, first.id],
      }),
    ).rejects.toThrow(/match active item ids/);
  });

  it("persists item date links, batches them, and keeps replacements atomic inside caller transactions", async () => {
    const seed = await seedEvent(ctx.db);
    const item = await createItem(ctx, seed, { name: "Date-scoped pass" });
    const otherItem = await createItem(ctx, seed, { name: "Meal ticket" });
    const firstDate = await seedEventDate(ctx.db, seed);
    const secondDate = await seedEventDate(ctx.db, seed);

    await ctx.repos.itemDates.replaceForItem({
      workspaceId: seed.workspaceId,
      itemId: item.id,
      eventDateIds: [firstDate.id],
    });
    await ctx.repos.itemDates.replaceForItem({
      workspaceId: seed.workspaceId,
      itemId: otherItem.id,
      eventDateIds: [secondDate.id],
    });

    await expect(
      ctx.db.transaction(async (tx) => {
        const repos = createRepositories(tx);
        await repos.itemDates.replaceForItem({
          workspaceId: seed.workspaceId,
          itemId: item.id,
          eventDateIds: [secondDate.id],
        });
        throw new Error("rollback");
      }),
    ).rejects.toThrow("rollback");

    expect(await ctx.repos.itemDates.listByItemIds({ itemIds: [] })).toEqual(
      [],
    );
    const dateLinks = await ctx.repos.itemDates.listByItemIds({
      itemIds: [item.id, otherItem.id],
    });
    expect(dateLinks).toHaveLength(2);
    expect(dateLinks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ itemId: item.id, eventDateId: firstDate.id }),
        expect.objectContaining({
          itemId: otherItem.id,
          eventDateId: secondDate.id,
        }),
      ]),
    );

    await ctx.repos.items.archive({ id: item.id });
    await ctx.db
      .update(items)
      .set({ deletedAt: new Date() })
      .where(eq(items.id, item.id));
    expect(
      await ctx.repos.itemDates.listReferencesForEventDateIds({
        eventDateIds: [firstDate.id],
      }),
    ).toEqual([{ eventDateId: firstDate.id, itemId: item.id }]);
    await expect(ctx.repos.eventDates.remove(firstDate.id)).rejects.toThrow();
    await ctx.db.delete(items).where(eq(items.id, item.id));
    expect(
      await ctx.repos.itemDates.listReferencesForEventDateIds({
        eventDateIds: [firstDate.id],
      }),
    ).toEqual([]);
    await expect(ctx.repos.eventDates.remove(firstDate.id)).resolves.toBe(
      undefined,
    );
  });

  it("persists item guestlist links, batches them, and blocks referenced hard deletes while allowing archive", async () => {
    const seed = await seedEvent(ctx.db);
    const item = await createItem(ctx, seed, { name: "Targeted pass" });
    const otherItem = await createItem(ctx, seed, { name: "General pass" });
    const firstGuestlist = await seedGuestlist(ctx.db, seed, "VIP");
    const secondGuestlist = await seedGuestlist(ctx.db, seed, "Crew");

    await ctx.repos.itemGuestlists.replaceForItem({
      workspaceId: seed.workspaceId,
      itemId: item.id,
      guestlistIds: [firstGuestlist.id],
    });
    await ctx.repos.itemGuestlists.replaceForItem({
      workspaceId: seed.workspaceId,
      itemId: otherItem.id,
      guestlistIds: [secondGuestlist.id],
    });

    await expect(
      ctx.db.transaction(async (tx) => {
        const repos = createRepositories(tx);
        await repos.itemGuestlists.replaceForItem({
          workspaceId: seed.workspaceId,
          itemId: item.id,
          guestlistIds: [secondGuestlist.id],
        });
        throw new Error("rollback");
      }),
    ).rejects.toThrow("rollback");

    expect(
      await ctx.repos.itemGuestlists.listByItemIds({ itemIds: [] }),
    ).toEqual([]);
    const guestlistLinks = await ctx.repos.itemGuestlists.listByItemIds({
      itemIds: [item.id, otherItem.id],
    });
    expect(guestlistLinks).toHaveLength(2);
    expect(guestlistLinks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          itemId: item.id,
          guestlistId: firstGuestlist.id,
        }),
        expect.objectContaining({
          itemId: otherItem.id,
          guestlistId: secondGuestlist.id,
        }),
      ]),
    );
    expect(
      await ctx.repos.itemGuestlists.listReferencesForGuestlistIds({
        guestlistIds: [firstGuestlist.id],
      }),
    ).toEqual([{ guestlistId: firstGuestlist.id, itemId: item.id }]);

    await expect(
      ctx.repos.guestlists.setStatus({
        id: firstGuestlist.id,
        status: "archived",
        archivedAt: new Date(),
      }),
    ).resolves.toMatchObject({ id: firstGuestlist.id, status: "archived" });
    await expect(
      ctx.db.delete(guestlists).where(eq(guestlists.id, firstGuestlist.id)),
    ).rejects.toThrow();

    await ctx.repos.items.archive({ id: item.id });
    await ctx.db
      .update(items)
      .set({ deletedAt: new Date() })
      .where(eq(items.id, item.id));
    expect(
      await ctx.repos.itemGuestlists.listReferencesForGuestlistIds({
        guestlistIds: [firstGuestlist.id],
      }),
    ).toEqual([{ guestlistId: firstGuestlist.id, itemId: item.id }]);
    await ctx.db.delete(items).where(eq(items.id, item.id));
    expect(
      await ctx.repos.itemGuestlists.listReferencesForGuestlistIds({
        guestlistIds: [firstGuestlist.id],
      }),
    ).toEqual([]);
    await expect(
      ctx.db.delete(guestlists).where(eq(guestlists.id, firstGuestlist.id)),
    ).resolves.toBeDefined();

    await expect(
      ctx.repos.itemGuestlists.replaceForItem({
        workspaceId: seed.workspaceId,
        itemId: otherItem.id,
        guestlistIds: [],
      }),
    ).resolves.toEqual([]);
  });

  it("can acquire the per-event advisory lock inside a transaction", async () => {
    const seed = await seedEvent(ctx.db);

    await expect(
      ctx.db.transaction(async (tx) => {
        await createRepositories(tx).items.lockEventItems(seed.eventId);
      }),
    ).resolves.toBeUndefined();
  });

  it("persists per-date limits, replaces atomically, and rejects non-positive limits", async () => {
    const seed = await seedEvent(ctx.db);
    const item = await createItem(ctx, seed, { name: "Per-date pass" });
    const otherItem = await createItem(ctx, seed, { name: "Per-date pass 2" });
    const firstDate = await seedEventDate(ctx.db, seed, {
      startsAt: new Date("2026-06-01T10:00:00Z"),
      endsAt: new Date("2026-06-01T12:00:00Z"),
    });
    const secondDate = await seedEventDate(ctx.db, seed, {
      startsAt: new Date("2026-06-02T10:00:00Z"),
      endsAt: new Date("2026-06-02T12:00:00Z"),
    });

    await ctx.repos.itemDateLimits.replaceForItem({
      workspaceId: seed.workspaceId,
      itemId: item.id,
      limits: [
        { eventDateId: firstDate.id, limit: 5 },
        { eventDateId: secondDate.id, limit: 3 },
      ],
    });
    await ctx.repos.itemDateLimits.replaceForItem({
      workspaceId: seed.workspaceId,
      itemId: otherItem.id,
      limits: [{ eventDateId: secondDate.id, limit: 4 }],
    });

    // Atomic rollback inside a transaction.
    await expect(
      ctx.db.transaction(async (tx) => {
        const repos = createRepositories(tx);
        await repos.itemDateLimits.replaceForItem({
          workspaceId: seed.workspaceId,
          itemId: item.id,
          limits: [{ eventDateId: firstDate.id, limit: 99 }],
        });
        throw new Error("rollback");
      }),
    ).rejects.toThrow("rollback");
    const afterRollback = await ctx.repos.itemDateLimits.listForItem(item.id);
    expect(afterRollback.map((row) => [row.eventDateId, row.limit])).toEqual([
      [firstDate.id, 5],
      [secondDate.id, 3],
    ]);

    // Non-positive limits are dropped before insert.
    await ctx.repos.itemDateLimits.replaceForItem({
      workspaceId: seed.workspaceId,
      itemId: item.id,
      limits: [
        { eventDateId: firstDate.id, limit: 0 },
        { eventDateId: secondDate.id, limit: 7 },
      ],
    });
    expect(await ctx.repos.itemDateLimits.listForItem(item.id)).toEqual([
      { eventDateId: secondDate.id, limit: 7 },
    ]);

    // Database CHECK constraint blocks raw non-positive inserts.
    await expect(
      ctx.db.insert(itemDateLimits).values({
        workspaceId: seed.workspaceId,
        itemId: item.id,
        eventDateId: firstDate.id,
        limit: 0,
      }),
    ).rejects.toThrow();

    // Unique constraint on (itemId, eventDateId).
    await expect(
      ctx.db.insert(itemDateLimits).values({
        workspaceId: seed.workspaceId,
        itemId: item.id,
        eventDateId: secondDate.id,
        limit: 9,
      }),
    ).rejects.toThrow();
  });

  it("batches per-date limits sorted by event-date start ascending with empty arrays for missing items", async () => {
    const seed = await seedEvent(ctx.db);
    const item = await createItem(ctx, seed, { name: "Indexed pass" });
    const itemNoLimits = await createItem(ctx, seed, { name: "Empty pass" });
    const ghostId = randomUUID();
    const lateDate = await seedEventDate(ctx.db, seed, {
      startsAt: new Date("2026-06-10T10:00:00Z"),
      endsAt: new Date("2026-06-10T12:00:00Z"),
    });
    const earlyDate = await seedEventDate(ctx.db, seed, {
      startsAt: new Date("2026-06-02T10:00:00Z"),
      endsAt: new Date("2026-06-02T12:00:00Z"),
    });
    const middleDate = await seedEventDate(ctx.db, seed, {
      startsAt: new Date("2026-06-05T10:00:00Z"),
      endsAt: new Date("2026-06-05T12:00:00Z"),
    });

    await ctx.repos.itemDateLimits.replaceForItem({
      workspaceId: seed.workspaceId,
      itemId: item.id,
      limits: [
        { eventDateId: lateDate.id, limit: 1 },
        { eventDateId: earlyDate.id, limit: 2 },
        { eventDateId: middleDate.id, limit: 3 },
      ],
    });

    const grouped = await ctx.repos.itemDateLimits.findItemDateLimitsByItemIds([
      item.id,
      itemNoLimits.id,
      ghostId,
    ]);
    expect(grouped.get(item.id)).toEqual([
      { eventDateId: earlyDate.id, limit: 2 },
      { eventDateId: middleDate.id, limit: 3 },
      { eventDateId: lateDate.id, limit: 1 },
    ]);
    expect(grouped.get(itemNoLimits.id)).toEqual([]);
    expect(grouped.get(ghostId)).toEqual([]);

    // Single-item listing is also sorted ascending.
    expect(await ctx.repos.itemDateLimits.listForItem(item.id)).toEqual([
      { eventDateId: earlyDate.id, limit: 2 },
      { eventDateId: middleDate.id, limit: 3 },
      { eventDateId: lateDate.id, limit: 1 },
    ]);

    // Empty input returns an empty Map.
    const emptyGrouped =
      await ctx.repos.itemDateLimits.findItemDateLimitsByItemIds([]);
    expect(emptyGrouped.size).toBe(0);
  });

  it("removes per-date limits for stale event dates and cascades on item delete", async () => {
    const seed = await seedEvent(ctx.db);
    const item = await createItem(ctx, seed, { name: "Stale-rule pass" });
    const dateA = await seedEventDate(ctx.db, seed, {
      startsAt: new Date("2026-06-01T10:00:00Z"),
      endsAt: new Date("2026-06-01T12:00:00Z"),
    });
    const dateB = await seedEventDate(ctx.db, seed, {
      startsAt: new Date("2026-06-02T10:00:00Z"),
      endsAt: new Date("2026-06-02T12:00:00Z"),
    });
    const dateC = await seedEventDate(ctx.db, seed, {
      startsAt: new Date("2026-06-03T10:00:00Z"),
      endsAt: new Date("2026-06-03T12:00:00Z"),
    });

    await ctx.repos.itemDateLimits.replaceForItem({
      workspaceId: seed.workspaceId,
      itemId: item.id,
      limits: [
        { eventDateId: dateA.id, limit: 1 },
        { eventDateId: dateB.id, limit: 2 },
        { eventDateId: dateC.id, limit: 3 },
      ],
    });

    await ctx.repos.itemDateLimits.removeByItemForEventDatesNotIn({
      itemId: item.id,
      keepEventDateIds: [dateA.id, dateC.id],
    });
    expect(
      (await ctx.repos.itemDateLimits.listForItem(item.id)).map(
        (row) => row.eventDateId,
      ),
    ).toEqual([dateA.id, dateC.id]);

    // Empty keep set deletes everything.
    await ctx.repos.itemDateLimits.removeByItemForEventDatesNotIn({
      itemId: item.id,
      keepEventDateIds: [],
    });
    expect(await ctx.repos.itemDateLimits.listForItem(item.id)).toEqual([]);

    // Cascade on hard-delete of item.
    await ctx.repos.itemDateLimits.replaceForItem({
      workspaceId: seed.workspaceId,
      itemId: item.id,
      limits: [{ eventDateId: dateA.id, limit: 5 }],
    });
    await ctx.db.delete(items).where(eq(items.id, item.id));
    expect(await ctx.repos.itemDateLimits.listForItem(item.id)).toEqual([]);
  });
});

type SeedEventResult = {
  userId: string;
  workspaceId: string;
  eventId: string;
};

const seedEvent = async (
  db: DbClient,
  args: { workspaceId?: string } = {},
): Promise<SeedEventResult> => {
  const [user] = await db
    .insert(users)
    .values({ email: `u-${randomUUID()}@example.com` })
    .returning();
  const workspaceId = args.workspaceId ?? (await seedWorkspace(db));
  const [event] = await db
    .insert(events)
    .values({
      workspaceId,
      name: "Launch",
      slug: `launch-${randomUUID()}`,
      timezone: "UTC",
      status: "active",
      createdBy: user?.id,
      updatedBy: user?.id,
    })
    .returning();

  if (!user || !event) throw new Error("seedEvent: insert returned no rows");
  return { userId: user.id, workspaceId, eventId: event.id };
};

const seedWorkspace = async (db: DbClient): Promise<string> => {
  const [workspace] = await db
    .insert(workspaces)
    .values({ name: "Acme", slug: `acme-${randomUUID()}` })
    .returning();
  if (!workspace) throw new Error("seedWorkspace: insert returned no rows");
  return workspace.id;
};

const seedEventDate = async (
  db: DbClient,
  seed: SeedEventResult,
  overrides: { startsAt?: Date; endsAt?: Date } = {},
) => {
  const [row] = await db
    .insert(eventDates)
    .values({
      workspaceId: seed.workspaceId,
      eventId: seed.eventId,
      startsAt: overrides.startsAt ?? new Date("2026-06-01T10:00:00Z"),
      endsAt: overrides.endsAt ?? new Date("2026-06-01T12:00:00Z"),
      name: `Show ${randomUUID()}`,
      isShowDay: true,
      createdBy: seed.userId,
      updatedBy: seed.userId,
    })
    .returning();
  if (!row) throw new Error("seedEventDate: insert returned no rows");
  return row;
};

const seedGuestlist = async (
  db: DbClient,
  seed: SeedEventResult,
  name: string,
) => {
  const slug = `${name.toLowerCase()}-${randomUUID()}`;
  const [row] = await db
    .insert(guestlists)
    .values({
      workspaceId: seed.workspaceId,
      eventId: seed.eventId,
      name,
      slug,
      codePrefix: name.slice(0, 3).toUpperCase(),
      sortOrder: 0,
      createdByUserId: seed.userId,
      updatedByUserId: seed.userId,
    })
    .returning();
  if (!row) throw new Error("seedGuestlist: insert returned no rows");
  return row;
};

const createItem = (
  ctx: Parameters<Parameters<typeof describeRepository>[1]>[0],
  seed: SeedEventResult,
  input: {
    name: string;
    quantityLimit?: number | null;
  },
) =>
  ctx.repos.items.create({
    workspaceId: seed.workspaceId,
    eventId: seed.eventId,
    name: input.name,
    category: "access",
    appliesToMode: "not_date_specific",
    quantityLimit: input.quantityLimit,
    createdByUserId: seed.userId,
    updatedByUserId: seed.userId,
  });
