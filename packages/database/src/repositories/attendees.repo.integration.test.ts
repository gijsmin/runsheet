import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { events, guestlists, users, workspaces } from "../schema";
import { describeRepository } from "../test/helpers/repository-db";
import type { DbClient } from "../types";
import { createRepositories } from ".";

describeRepository("attendee repositories", (ctx) => {
  it("allocates a unique, monotonic display_number per event under the advisory lock", async () => {
    const a = await seedEventWithGuestlist(ctx.db);

    const allocate = (name: string) =>
      ctx.db.transaction(async (tx) => {
        const repos = createRepositories(tx);
        await repos.attendees.lockEventAttendees(a.eventId);
        const displayNumber = await repos.attendees.nextDisplayNumberForEvent(
          a.eventId,
        );
        return repos.attendees.create({
          workspaceId: a.workspaceId,
          eventId: a.eventId,
          guestlistId: a.guestlistId,
          displayNumber,
          name,
        });
      });

    const first = await allocate("Ada");
    const second = await allocate("Grace");

    expect(first.displayNumber).toBe(1);
    expect(second.displayNumber).toBe(2);
    expect(first.status).toBe("approved");
    expect(first.source).toBe("internal");
  });

  it("rejects a duplicate (event_id, display_number) but allows the same number in another event", async () => {
    const a = await seedEventWithGuestlist(ctx.db);
    await ctx.repos.attendees.create({
      workspaceId: a.workspaceId,
      eventId: a.eventId,
      guestlistId: a.guestlistId,
      displayNumber: 1,
      name: "Ada",
    });

    await expect(
      ctx.repos.attendees.create({
        workspaceId: a.workspaceId,
        eventId: a.eventId,
        guestlistId: a.guestlistId,
        displayNumber: 1,
        name: "Dup",
      }),
    ).rejects.toThrow();

    // Same number is fine in a different event (and different workspace).
    const b = await seedEventWithGuestlist(ctx.db);
    const other = await ctx.repos.attendees.create({
      workspaceId: b.workspaceId,
      eventId: b.eventId,
      guestlistId: b.guestlistId,
      displayNumber: 1,
      name: "Linus",
    });
    expect(other.displayNumber).toBe(1);
    expect(other.workspaceId).toBe(b.workspaceId);
    expect(other.workspaceId).not.toBe(a.workspaceId);
  });

  it("never reuses a soft-deleted display_number (max + 1, not row count)", async () => {
    const a = await seedEventWithGuestlist(ctx.db);
    const allocate = (name: string) =>
      ctx.db.transaction(async (tx) => {
        const repos = createRepositories(tx);
        await repos.attendees.lockEventAttendees(a.eventId);
        const displayNumber = await repos.attendees.nextDisplayNumberForEvent(
          a.eventId,
        );
        return repos.attendees.create({
          workspaceId: a.workspaceId,
          eventId: a.eventId,
          guestlistId: a.guestlistId,
          displayNumber,
          name,
        });
      });

    const first = await allocate("Ada");
    const second = await allocate("Grace");
    await ctx.repos.attendees.softDelete({ id: second.id });

    // After soft-deleting #2, the next allocation must be #3, not a reused #2.
    const third = await allocate("Linus");
    expect([
      first.displayNumber,
      second.displayNumber,
      third.displayNumber,
    ]).toEqual([1, 2, 3]);
  });

  it("yields distinct numbers for concurrent allocations serialized by the advisory lock", async () => {
    const a = await seedEventWithGuestlist(ctx.db);
    const allocate = (name: string) =>
      ctx.db.transaction(async (tx) => {
        const repos = createRepositories(tx);
        await repos.attendees.lockEventAttendees(a.eventId);
        const displayNumber = await repos.attendees.nextDisplayNumberForEvent(
          a.eventId,
        );
        return repos.attendees.create({
          workspaceId: a.workspaceId,
          eventId: a.eventId,
          guestlistId: a.guestlistId,
          displayNumber,
          name,
        });
      });

    const created = await Promise.all([
      allocate("a"),
      allocate("b"),
      allocate("c"),
      allocate("d"),
      allocate("e"),
    ]);
    const numbers = created
      .map((row) => row.displayNumber)
      .sort((x, y) => x - y);
    expect(numbers).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(numbers).size).toBe(5);
  });

  it("lists attendees grouped by status then display_number, excluding soft-deleted by default", async () => {
    const a = await seedEventWithGuestlist(ctx.db);
    const declined = await ctx.repos.attendees.create({
      workspaceId: a.workspaceId,
      eventId: a.eventId,
      guestlistId: a.guestlistId,
      displayNumber: 1,
      name: "Declined",
      status: "declined",
    });
    const pending = await ctx.repos.attendees.create({
      workspaceId: a.workspaceId,
      eventId: a.eventId,
      guestlistId: a.guestlistId,
      displayNumber: 2,
      name: "Pending",
      status: "pending",
    });
    const approved = await ctx.repos.attendees.create({
      workspaceId: a.workspaceId,
      eventId: a.eventId,
      guestlistId: a.guestlistId,
      displayNumber: 3,
      name: "Approved",
      status: "approved",
    });
    const deleted = await ctx.repos.attendees.create({
      workspaceId: a.workspaceId,
      eventId: a.eventId,
      guestlistId: a.guestlistId,
      displayNumber: 4,
      name: "Gone",
      status: "approved",
    });
    await ctx.repos.attendees.softDelete({ id: deleted.id });

    const listed = await ctx.repos.attendees.listForEvent({
      eventId: a.eventId,
    });
    expect(listed.map((row) => row.id)).toEqual([
      pending.id,
      approved.id,
      declined.id,
    ]);

    const withDeleted = await ctx.repos.attendees.listForEvent({
      eventId: a.eventId,
      filter: { includeDeleted: true },
    });
    expect(withDeleted.map((row) => row.id)).toContain(deleted.id);

    const onlyPending = await ctx.repos.attendees.listForEvent({
      eventId: a.eventId,
      filter: { status: "pending" },
    });
    expect(onlyPending.map((row) => row.id)).toEqual([pending.id]);
  });

  it("restores a soft-deleted attendee and supports batch lookups by event", async () => {
    const a = await seedEventWithGuestlist(ctx.db);
    const b = await seedEventWithGuestlist(ctx.db);

    expect(await ctx.repos.attendees.listByEventIds({ eventIds: [] })).toEqual(
      [],
    );

    const inA = await ctx.repos.attendees.create({
      workspaceId: a.workspaceId,
      eventId: a.eventId,
      guestlistId: a.guestlistId,
      displayNumber: 1,
      name: "InA",
    });
    const inB = await ctx.repos.attendees.create({
      workspaceId: b.workspaceId,
      eventId: b.eventId,
      guestlistId: b.guestlistId,
      displayNumber: 1,
      name: "InB",
    });

    await ctx.repos.attendees.softDelete({ id: inA.id });
    const restored = await ctx.repos.attendees.restore({ id: inA.id });
    expect(restored.deletedAt).toBeNull();

    const batched = await ctx.repos.attendees.listByEventIds({
      eventIds: [a.eventId, b.eventId],
    });
    const byEvent = new Map<string, string[]>();
    for (const row of batched) {
      byEvent.set(row.eventId, [...(byEvent.get(row.eventId) ?? []), row.id]);
    }
    expect(byEvent.get(a.eventId)).toEqual([inA.id]);
    expect(byEvent.get(b.eventId)).toEqual([inB.id]);
  });

  it("counts non-deleted attendees grouped by guestlist (excludes soft-deleted; omits empty/unknown)", async () => {
    const a = await seedEventWithGuestlist(ctx.db);
    const [vip] = await ctx.db
      .insert(guestlists)
      .values({
        workspaceId: a.workspaceId,
        eventId: a.eventId,
        name: "VIP",
        slug: `vip-${randomUUID()}`,
        codePrefix: "VIP",
        sortOrder: 1,
      })
      .returning();
    if (!vip) throw new Error("vip guestlist seed failed");

    const base = { workspaceId: a.workspaceId, eventId: a.eventId };
    await ctx.repos.attendees.create({
      ...base,
      guestlistId: a.guestlistId,
      displayNumber: 1,
      name: "Crew A",
    });
    const removed = await ctx.repos.attendees.create({
      ...base,
      guestlistId: a.guestlistId,
      displayNumber: 2,
      name: "Crew gone",
    });
    await ctx.repos.attendees.softDelete({ id: removed.id });
    await ctx.repos.attendees.create({
      ...base,
      guestlistId: vip.id,
      displayNumber: 3,
      name: "VIP A",
    });

    const counts = await ctx.repos.attendees.countActiveByGuestlistIds({
      guestlistIds: [a.guestlistId, vip.id, randomUUID()],
    });
    const byId = new Map(counts.map((row) => [row.guestlistId, row.count]));
    // Crew: 2 created, 1 soft-deleted -> 1. VIP: 1. Unknown guestlist: no row.
    expect(byId.get(a.guestlistId)).toBe(1);
    expect(byId.get(vip.id)).toBe(1);
    expect(byId.size).toBe(2);

    expect(
      await ctx.repos.attendees.countActiveByGuestlistIds({ guestlistIds: [] }),
    ).toEqual([]);
  });

  it("counts active attendees in the largest non-archived event for a workspace", async () => {
    const a = await seedEventWithGuestlist(ctx.db);
    const base = {
      workspaceId: a.workspaceId,
      eventId: a.eventId,
      guestlistId: a.guestlistId,
    };
    // Event A (active): 2 active + 1 soft-deleted (the deleted row is excluded).
    await ctx.repos.attendees.create({
      ...base,
      displayNumber: 1,
      name: "Ada",
    });
    await ctx.repos.attendees.create({
      ...base,
      displayNumber: 2,
      name: "Grace",
    });
    const gone = await ctx.repos.attendees.create({
      ...base,
      displayNumber: 3,
      name: "Gone",
    });
    await ctx.repos.attendees.softDelete({ id: gone.id });

    // An archived event in the same workspace with MORE attendees must not win.
    const [archived] = await ctx.db
      .insert(events)
      .values({
        workspaceId: a.workspaceId,
        name: "Archived",
        slug: `archived-${randomUUID()}`,
        timezone: "UTC",
        status: "archived",
        archivedAt: new Date(),
      })
      .returning();
    const [archivedGuestlist] = await ctx.db
      .insert(guestlists)
      .values({
        workspaceId: a.workspaceId,
        eventId: archived?.id ?? "",
        name: "Arch crew",
        slug: `arch-crew-${randomUUID()}`,
        codePrefix: "ARC",
        sortOrder: 0,
      })
      .returning();
    for (let i = 1; i <= 3; i += 1) {
      await ctx.repos.attendees.create({
        workspaceId: a.workspaceId,
        eventId: archived?.id ?? "",
        guestlistId: archivedGuestlist?.id ?? "",
        displayNumber: i,
        name: `Arch ${i}`,
      });
    }

    expect(
      await ctx.repos.attendees.countLargestActiveForWorkspace(a.workspaceId),
    ).toEqual({ eventId: a.eventId, eventName: "Launch", count: 2 });
  });

  it("returns a zero count when the workspace has no active attendees", async () => {
    const a = await seedEventWithGuestlist(ctx.db);

    expect(
      await ctx.repos.attendees.countLargestActiveForWorkspace(a.workspaceId),
    ).toEqual({ eventId: a.eventId, eventName: "Launch", count: 0 });
  });
});

const seedEventWithGuestlist = async (db: DbClient) => {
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
  const [guestlist] = await db
    .insert(guestlists)
    .values({
      workspaceId: workspace?.id ?? "",
      eventId: event?.id ?? "",
      name: "Crew",
      slug: `crew-${randomUUID()}`,
      codePrefix: "CRW",
      sortOrder: 0,
    })
    .returning();

  if (!user || !workspace || !event || !guestlist) {
    throw new Error("seed failed");
  }
  return {
    userId: user.id,
    workspaceId: workspace.id,
    eventId: event.id,
    guestlistId: guestlist.id,
  };
};
