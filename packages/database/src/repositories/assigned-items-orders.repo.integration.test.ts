import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import {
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

describeRepository("assigned-items / attendees order extensions", (ctx) => {
  it("admits exactly the three row shapes and rejects everything else (CHECK matrix)", async () => {
    const s = await seedOrderRowsScaffold(ctx.db);

    // Shape 1: internal attendee item (attendee set, no order) — today's rows.
    const internal = await ctx.repos.assignedItems.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      attendeeId: s.attendeeId,
      itemId: s.itemId,
    });
    expect(internal.scope).toBe("attendee");
    expect(internal.orderId).toBeNull();

    // Shape 2: partner-order attendee item (attendee + order).
    const orderAttendee = await ctx.repos.assignedItems.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      attendeeId: s.attendeeId,
      orderId: s.orderId,
      scope: "attendee",
      itemId: s.itemId,
      status: "pending",
    });
    expect(orderAttendee.orderId).toBe(s.orderId);

    // Shape 3: order-level item (order set, no attendee).
    const orderScoped = await ctx.repos.assignedItems.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      orderId: s.orderId,
      scope: "order",
      itemId: s.itemId,
      status: "pending",
    });
    expect(orderScoped.attendeeId).toBeNull();

    // scope='order' with an attendee attached: rejected.
    await expect(
      ctx.repos.assignedItems.create({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        attendeeId: s.attendeeId,
        orderId: s.orderId,
        scope: "order",
        itemId: s.itemId,
      }),
    ).rejects.toThrow();

    // scope='order' without an order: rejected.
    await expect(
      ctx.repos.assignedItems.create({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        scope: "order",
        itemId: s.itemId,
      }),
    ).rejects.toThrow();

    // scope='attendee' without an attendee: rejected.
    await expect(
      ctx.repos.assignedItems.create({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        orderId: s.orderId,
        scope: "attendee",
        itemId: s.itemId,
      }),
    ).rejects.toThrow();
  });

  it("rejects order attachment across event or workspace boundaries (both tables)", async () => {
    const s = await seedOrderRowsScaffold(ctx.db);
    const other = await seedOrderRowsScaffold(ctx.db);

    // assigned_items: row seeded in event A attached to an order in event B.
    await expect(
      ctx.repos.assignedItems.create({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        orderId: other.orderId,
        scope: "order",
        itemId: s.itemId,
      }),
    ).rejects.toThrow(/workspace and event/);

    // attendees: same rule.
    await expect(
      ctx.repos.attendees.create({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        guestlistId: s.guestlistId,
        displayNumber: 99,
        name: "Crosswired",
        orderId: other.orderId,
        source: "order_portal",
      }),
    ).rejects.toThrow(/workspace and event/);
  });

  it("attaches portal attendees to the order and counts them by status", async () => {
    const s = await seedOrderRowsScaffold(ctx.db);
    const portalAttendee = await ctx.repos.attendees.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      guestlistId: s.guestlistId,
      displayNumber: 50,
      name: "Portal Guard",
      orderId: s.orderId,
      source: "order_portal",
      status: "pending",
    });
    expect(portalAttendee.orderId).toBe(s.orderId);
    expect(portalAttendee.reviewNote).toBeNull();

    const counts = await ctx.repos.attendees.countByOrderAndStatus(s.orderId);
    expect(counts).toEqual([{ status: "pending", count: 1 }]);
  });

  it("excludes scope='order' rows from attendee-keyed reads and includes them in order reads", async () => {
    const s = await seedOrderRowsScaffold(ctx.db);
    await ctx.repos.assignedItems.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      attendeeId: s.attendeeId,
      orderId: s.orderId,
      scope: "attendee",
      itemId: s.itemId,
      status: "pending",
    });
    await ctx.repos.assignedItems.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      orderId: s.orderId,
      scope: "order",
      itemId: s.itemId,
      status: "pending",
    });

    const attendeeKeyed = await ctx.repos.assignedItems.listByAttendeeIds({
      attendeeIds: [s.attendeeId],
    });
    expect(attendeeKeyed).toHaveLength(1);
    expect(attendeeKeyed[0]?.scope).toBe("attendee");

    const orderRows = await ctx.repos.assignedItems.listByOrderId({
      orderId: s.orderId,
    });
    expect(orderRows).toHaveLength(2);
    const orderOnly = await ctx.repos.assignedItems.listByOrderId({
      orderId: s.orderId,
      scope: "order",
    });
    expect(orderOnly).toHaveLength(1);
    expect(orderOnly[0]?.attendeeId).toBeNull();
  });

  it("groups per-cell request counts by (item, date?, scope, status)", async () => {
    const s = await seedOrderRowsScaffold(ctx.db);
    const mk = (
      scope: "attendee" | "order",
      status: "pending" | "approved" | "declined",
    ) =>
      ctx.repos.assignedItems.create({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        ...(scope === "attendee" ? { attendeeId: s.attendeeId } : {}),
        orderId: s.orderId,
        scope,
        itemId: s.itemId,
        status,
      });
    await mk("attendee", "pending");
    await mk("attendee", "pending");
    await mk("attendee", "declined");
    await mk("order", "approved");

    const cells = await ctx.repos.assignedItems.countCellsByOrderId(s.orderId);
    const key = (c: (typeof cells)[number]) =>
      `${c.scope}:${c.status}:${c.eventDateId ?? "none"}`;
    const byKey = new Map(cells.map((c) => [key(c), c.count]));
    expect(byKey.get("attendee:pending:none")).toBe(2);
    expect(byKey.get("attendee:declined:none")).toBe(1);
    expect(byKey.get("order:approved:none")).toBe(1);
  });

  it("leaves pre-existing rows reading as scope='attendee' with null order_id", async () => {
    const s = await seedOrderRowsScaffold(ctx.db);
    const row = await ctx.repos.assignedItems.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      attendeeId: s.attendeeId,
      itemId: s.itemId,
    });
    const readBack = await ctx.repos.assignedItems.findById(row.id);
    expect(readBack?.scope).toBe("attendee");
    expect(readBack?.orderId).toBeNull();
    expect(readBack?.reviewNote).toBeNull();
  });
});

const seedOrderRowsScaffold = async (db: DbClient) => {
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
  const [partner] = await db
    .insert(partners)
    .values({
      workspaceId: workspace?.id ?? "",
      name: "Bella Foods",
      type: "supplier",
    })
    .returning();
  const [guestlist] = await db
    .insert(guestlists)
    .values({
      workspaceId: workspace?.id ?? "",
      eventId: event?.id ?? "",
      name: "Vendors",
      slug: `vendors-${randomUUID()}`,
      codePrefix: "VND",
      sortOrder: 0,
    })
    .returning();
  const [item] = await db
    .insert(items)
    .values({
      workspaceId: workspace?.id ?? "",
      eventId: event?.id ?? "",
      name: "Power drop — 16A",
      category: "logistics",
      appliesToMode: "not_date_specific",
      assignmentScope: "attendees_and_orders",
    })
    .returning();

  if (!user || !workspace || !event || !partner || !guestlist || !item) {
    throw new Error("seed failed");
  }

  const repos = createRepositories(db);
  const order = await repos.orders.create({
    workspaceId: workspace.id,
    eventId: event.id,
    partnerId: partner.id,
    displayNumber: 1,
  });
  const attendee = await repos.attendees.create({
    workspaceId: workspace.id,
    eventId: event.id,
    guestlistId: guestlist.id,
    displayNumber: 1,
    name: "Vera Vendor",
  });

  return {
    userId: user.id,
    workspaceId: workspace.id,
    eventId: event.id,
    partnerId: partner.id,
    guestlistId: guestlist.id,
    itemId: item.id,
    orderId: order.id,
    attendeeId: attendee.id,
  };
};
