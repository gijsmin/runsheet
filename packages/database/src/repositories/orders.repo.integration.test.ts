import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import {
  eventDates,
  events,
  guestlists,
  items,
  partners,
  users,
  workspaces,
} from "../schema";
import { describeRepository } from "../test/helpers/repository-db";
import type { DbClient } from "../types";
import { createRepositories } from ".";

describeRepository("order repositories", (ctx) => {
  it("yields distinct display numbers for concurrent allocations under the advisory lock", async () => {
    const s = await seedOrderScaffold(ctx.db);
    const allocate = () =>
      ctx.db.transaction(async (tx) => {
        const repos = createRepositories(tx);
        await repos.orders.lockEventOrders(s.eventId);
        const displayNumber = await repos.orders.nextDisplayNumberForEvent(
          s.eventId,
        );
        return repos.orders.create({
          workspaceId: s.workspaceId,
          eventId: s.eventId,
          partnerId: s.partnerId,
          displayNumber,
        });
      });

    const created = await Promise.all([
      allocate(),
      allocate(),
      allocate(),
      allocate(),
      allocate(),
    ]);
    const numbers = created
      .map((row) => row.displayNumber)
      .sort((a, b) => a - b);
    expect(numbers).toEqual([1, 2, 3, 4, 5]);
  });

  it("never reuses a soft-deleted display_number (max + 1, not row count)", async () => {
    const s = await seedOrderScaffold(ctx.db);
    const allocate = () =>
      ctx.db.transaction(async (tx) => {
        const repos = createRepositories(tx);
        await repos.orders.lockEventOrders(s.eventId);
        const displayNumber = await repos.orders.nextDisplayNumberForEvent(
          s.eventId,
        );
        return repos.orders.create({
          workspaceId: s.workspaceId,
          eventId: s.eventId,
          partnerId: s.partnerId,
          displayNumber,
        });
      });

    const first = await allocate();
    const second = await allocate();
    await ctx.repos.orders.softDelete({ id: second.id });
    const third = await allocate();
    expect([
      first.displayNumber,
      second.displayNumber,
      third.displayNumber,
    ]).toEqual([1, 2, 3]);
  });

  it("rejects a duplicate (event_id, display_number)", async () => {
    const s = await seedOrderScaffold(ctx.db);
    await ctx.repos.orders.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      partnerId: s.partnerId,
      displayNumber: 1,
    });
    await expect(
      ctx.repos.orders.create({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        partnerId: s.partnerId,
        displayNumber: 1,
      }),
    ).rejects.toThrow();
  });

  it("excludes access_key from every general-purpose read shape", async () => {
    const s = await seedOrderScaffold(ctx.db);
    const order = await ctx.repos.orders.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      partnerId: s.partnerId,
      displayNumber: 1,
    });
    await ctx.repos.orders.setAccessKey({
      id: order.id,
      accessKey: "Aa1Bb2Cc3Dd4Ee5Ff6Gg7Hh8",
    });

    expect(order).not.toHaveProperty("accessKey");
    const byId = await ctx.repos.orders.findById(order.id);
    expect(byId).not.toHaveProperty("accessKey");
    const listed = await ctx.repos.orders.listForEvent({ eventId: s.eventId });
    for (const row of listed) expect(row).not.toHaveProperty("accessKey");
    const byKey = await ctx.repos.orders.findByAccessKey(
      "Aa1Bb2Cc3Dd4Ee5Ff6Gg7Hh8",
    );
    expect(byKey?.id).toBe(order.id);
    expect(byKey).not.toHaveProperty("accessKey");

    // The dedicated credential path is the only read that returns the key.
    await expect(ctx.repos.orders.getAccessKeyById(order.id)).resolves.toBe(
      "Aa1Bb2Cc3Dd4Ee5Ff6Gg7Hh8",
    );
  });

  it("enforces the unique access key and does not resolve soft-deleted orders by key", async () => {
    const s = await seedOrderScaffold(ctx.db);
    const key = "Zz9Yy8Xx7Ww6Vv5Uu4Tt3Ss2";
    const order = await ctx.repos.orders.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      partnerId: s.partnerId,
      displayNumber: 1,
    });
    await ctx.repos.orders.setAccessKey({ id: order.id, accessKey: key });

    const other = await ctx.repos.orders.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      partnerId: s.partnerId,
      displayNumber: 2,
    });
    await expect(
      ctx.repos.orders.setAccessKey({ id: other.id, accessKey: key }),
    ).rejects.toThrow();

    await ctx.repos.orders.softDelete({ id: order.id });
    await expect(ctx.repos.orders.findByAccessKey(key)).resolves.toBeNull();
  });

  it("rejects max_attendees <= 0 and a negative allocation limit via CHECK constraints", async () => {
    const s = await seedOrderScaffold(ctx.db);
    await expect(
      ctx.repos.orders.create({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        partnerId: s.partnerId,
        displayNumber: 1,
        maxAttendees: 0,
      }),
    ).rejects.toThrow();

    const order = await ctx.repos.orders.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      partnerId: s.partnerId,
      displayNumber: 2,
    });
    await expect(
      ctx.repos.orderItemAllocations.create({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        orderId: order.id,
        itemId: s.itemId,
        scope: "attendee",
        limit: -1,
      }),
    ).rejects.toThrow();
  });

  it("accepts dated + undated allocation slots per scope and rejects duplicate slots", async () => {
    const s = await seedOrderScaffold(ctx.db);
    const order = await ctx.repos.orders.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      partnerId: s.partnerId,
      displayNumber: 1,
    });
    const base = {
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      orderId: order.id,
      itemId: s.itemId,
    };

    // Same item: undated attendee slot, undated order slot, dated attendee slot.
    await ctx.repos.orderItemAllocations.create({
      ...base,
      scope: "attendee",
      limit: 10,
    });
    await ctx.repos.orderItemAllocations.create({
      ...base,
      scope: "order",
      limit: 2,
    });
    await ctx.repos.orderItemAllocations.create({
      ...base,
      scope: "attendee",
      eventDateId: s.eventDateId,
      limit: 5,
    });

    await expect(
      ctx.repos.orderItemAllocations.create({
        ...base,
        scope: "attendee",
        limit: 99,
      }),
    ).rejects.toThrow();
    await expect(
      ctx.repos.orderItemAllocations.create({
        ...base,
        scope: "attendee",
        eventDateId: s.eventDateId,
        limit: 99,
      }),
    ).rejects.toThrow();
  });

  it("cascades orders on event delete and restricts partner delete while orders exist", async () => {
    const s = await seedOrderScaffold(ctx.db);
    const order = await ctx.repos.orders.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      partnerId: s.partnerId,
      displayNumber: 1,
    });

    await expect(
      ctx.db.delete(partners).where(eq(partners.id, s.partnerId)),
    ).rejects.toThrow();

    await ctx.db.delete(events).where(eq(events.id, s.eventId));
    await expect(ctx.repos.orders.findById(order.id)).resolves.toBeNull();
  });

  it("counts non-deleted orders for the plan gate and reports the largest event count", async () => {
    const s = await seedOrderScaffold(ctx.db);
    const create = (displayNumber: number) =>
      ctx.repos.orders.create({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        partnerId: s.partnerId,
        displayNumber,
      });
    const first = await create(1);
    await create(2);
    await create(3);
    await expect(ctx.repos.orders.countForEvent(s.eventId)).resolves.toBe(3);

    await ctx.repos.orders.softDelete({ id: first.id });
    await expect(ctx.repos.orders.countForEvent(s.eventId)).resolves.toBe(2);

    const largest = await ctx.repos.orders.countLargestForWorkspace(
      s.workspaceId,
    );
    expect(largest).toEqual({
      eventId: s.eventId,
      eventName: "Launch",
      count: 2,
    });
  });
});

const seedOrderScaffold = async (db: DbClient) => {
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
  const [eventDate] = await db
    .insert(eventDates)
    .values({
      workspaceId: workspace?.id ?? "",
      eventId: event?.id ?? "",
      startsAt: new Date("2026-08-01T10:00:00Z"),
      endsAt: new Date("2026-08-01T22:00:00Z"),
    })
    .returning();
  const [partner] = await db
    .insert(partners)
    .values({
      workspaceId: workspace?.id ?? "",
      name: "Shield Security",
      type: "security",
    })
    .returning();
  const [guestlist] = await db
    .insert(guestlists)
    .values({
      workspaceId: workspace?.id ?? "",
      eventId: event?.id ?? "",
      name: "Security",
      slug: `security-${randomUUID()}`,
      codePrefix: "SEC",
      sortOrder: 0,
    })
    .returning();
  const [item] = await db
    .insert(items)
    .values({
      workspaceId: workspace?.id ?? "",
      eventId: event?.id ?? "",
      name: "Guard badge",
      category: "access",
      appliesToMode: "not_date_specific",
      assignmentScope: "attendees_and_orders",
    })
    .returning();

  if (
    !user ||
    !workspace ||
    !event ||
    !eventDate ||
    !partner ||
    !guestlist ||
    !item
  ) {
    throw new Error("seed failed");
  }
  return {
    userId: user.id,
    workspaceId: workspace.id,
    eventId: event.id,
    eventDateId: eventDate.id,
    partnerId: partner.id,
    guestlistId: guestlist.id,
    itemId: item.id,
  };
};
