import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import {
  type AssignedItem,
  attendees,
  checkIns,
  eventDates,
  events,
  guestlists,
  items,
  users,
  workspaces,
} from "../schema";
import { describeRepository } from "../test/helpers/repository-db";
import type { DbClient } from "../types";

describeRepository("check-ins repository", (ctx) => {
  it("creates an active check-in, reads it, and enforces one active per (attendee, date)", async () => {
    const base = await seedBase(ctx.db);
    const created = await ctx.repos.checkIns.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      attendeeId: base.attendeeId,
      eventDateId: base.eventDateId,
      checkedInByActorType: "user",
      checkedInByActorId: base.userId,
    });
    expect(created.undoneAt).toBeNull();
    expect(created.eventDateId).toBe(base.eventDateId);

    const active = await ctx.repos.checkIns.findActiveByAttendeeIdAndDate(
      base.attendeeId,
      base.eventDateId,
    );
    expect(active?.id).toBe(created.id);

    // Partial unique index: a second active check-in for the SAME date fails…
    await expect(
      ctx.repos.checkIns.create({
        workspaceId: base.workspaceId,
        eventId: base.eventId,
        attendeeId: base.attendeeId,
        eventDateId: base.eventDateId,
      }),
    ).rejects.toThrow();

    // …but a check-in for a different date is allowed — each date is independent.
    const secondDateId = await insertEventDate(ctx.db, base);
    const second = await ctx.repos.checkIns.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      attendeeId: base.attendeeId,
      eventDateId: secondDateId,
    });
    expect(second.eventDateId).toBe(secondDateId);
    expect(second.undoneAt).toBeNull();
  });

  it("undo preserves history, is idempotent, and allows a fresh re-check-in", async () => {
    const base = await seedBase(ctx.db);
    const first = await ctx.repos.checkIns.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      attendeeId: base.attendeeId,
    });

    const undone = await ctx.repos.checkIns.undoActiveByAttendeeIdAndDate({
      attendeeId: base.attendeeId,
      eventDateId: null,
      undoneByActorType: "user",
      undoneByActorId: base.userId,
    });
    expect(undone?.id).toBe(first.id);
    expect(undone?.undoneAt).not.toBeNull();
    expect(
      await ctx.repos.checkIns.findActiveByAttendeeId(base.attendeeId),
    ).toBeNull();
    // Double-undo: no active row to undo → null, no error.
    expect(
      await ctx.repos.checkIns.undoActiveByAttendeeIdAndDate({
        attendeeId: base.attendeeId,
        eventDateId: null,
      }),
    ).toBeNull();

    // Re-check-in creates a new active row; the undone row is preserved.
    const second = await ctx.repos.checkIns.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      attendeeId: base.attendeeId,
    });
    expect(second.id).not.toBe(first.id);
    const allRows = await ctx.db
      .select()
      .from(checkIns)
      .where(eq(checkIns.attendeeId, base.attendeeId));
    expect(allRows).toHaveLength(2);
  });

  it("batches active check-ins by attendee, excluding undone rows", async () => {
    const base = await seedBase(ctx.db);
    const other = await ctx.repos.attendees.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      guestlistId: base.guestlistId,
      displayNumber: 2,
      name: "Bob",
    });
    await ctx.repos.checkIns.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      attendeeId: base.attendeeId,
    });
    await ctx.repos.checkIns.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      attendeeId: other.id,
    });
    await ctx.repos.checkIns.undoActiveByAttendeeIdAndDate({
      attendeeId: other.id,
      eventDateId: null,
    });

    const active = await ctx.repos.checkIns.listActiveByAttendeeIds({
      attendeeIds: [base.attendeeId, other.id],
    });
    expect(active.map((row) => row.attendeeId)).toEqual([base.attendeeId]);
    expect(
      await ctx.repos.checkIns.listActiveByAttendeeIds({ attendeeIds: [] }),
    ).toEqual([]);
  });

  it("undoes each date independently — undoing one date leaves the other active", async () => {
    const base = await seedBase(ctx.db);
    const secondDateId = await insertEventDate(ctx.db, base);
    await ctx.repos.checkIns.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      attendeeId: base.attendeeId,
      eventDateId: base.eventDateId,
    });
    await ctx.repos.checkIns.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      attendeeId: base.attendeeId,
      eventDateId: secondDateId,
    });

    // Undo only the first date.
    const undone = await ctx.repos.checkIns.undoActiveByAttendeeIdAndDate({
      attendeeId: base.attendeeId,
      eventDateId: base.eventDateId,
    });
    expect(undone?.eventDateId).toBe(base.eventDateId);

    // The first date is no longer active; the second remains.
    expect(
      await ctx.repos.checkIns.findActiveByAttendeeIdAndDate(
        base.attendeeId,
        base.eventDateId,
      ),
    ).toBeNull();
    const active = await ctx.repos.checkIns.listActiveByAttendeeIds({
      attendeeIds: [base.attendeeId],
    });
    expect(active).toHaveLength(1);
    expect(active[0]?.eventDateId).toBe(secondDateId);
  });
});

describeRepository("assigned-items issuing writes", (ctx) => {
  it("issues only eligible rows and reverts only issued rows", async () => {
    const base = await seedBase(ctx.db);
    const [item] = await ctx.db
      .insert(items)
      .values({
        workspaceId: base.workspaceId,
        eventId: base.eventId,
        name: "Wristband",
        category: "merch",
        appliesToMode: "not_date_specific",
      })
      .returning();
    if (!item) throw new Error("item seed failed");

    const mk = (status: AssignedItem["status"]) =>
      ctx.repos.assignedItems.create({
        workspaceId: base.workspaceId,
        eventId: base.eventId,
        attendeeId: base.attendeeId,
        itemId: item.id,
        status,
      });
    const approved = await mk("approved");
    const pending = await mk("pending");
    const declined = await mk("declined");
    const deleted = await mk("approved");
    await ctx.repos.assignedItems.softDelete({ id: deleted.id });

    // Only the approved, unissued, non-deleted row is issued; the rest skipped.
    const issued = await ctx.repos.assignedItems.issueByIds({
      ids: [approved.id, pending.id, declined.id, deleted.id],
      issuedByActorType: "user",
      issuedByActorId: base.userId,
      issueSource: "internal",
    });
    expect(issued.map((r) => r.id)).toEqual([approved.id]);
    expect(issued[0]?.issueSource).toBe("internal");
    expect(issued[0]?.issuedByActorType).toBe("user");
    expect(issued[0]?.issuedByActorId).toBe(base.userId);
    expect(issued[0]?.issuedAt).not.toBeNull();

    // Re-issuing an already-issued row is a no-op.
    expect(
      await ctx.repos.assignedItems.issueByIds({
        ids: [approved.id],
        issuedByActorType: "user",
        issuedByActorId: base.userId,
        issueSource: "internal",
      }),
    ).toEqual([]);

    // Undo clears issuing state only on the currently-issued row.
    const reverted = await ctx.repos.assignedItems.undoIssueByIds({
      ids: [approved.id, pending.id],
    });
    expect(reverted.map((r) => r.id)).toEqual([approved.id]);
    expect(reverted[0]?.issuedAt).toBeNull();
    expect(reverted[0]?.issueSource).toBeNull();
    expect(reverted[0]?.issuedByActorType).toBeNull();
    expect(reverted[0]?.issuedByActorId).toBeNull();
  });
});

const seedBase = async (db: DbClient) => {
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
  const [eventDate] = await db
    .insert(eventDates)
    .values({
      workspaceId: workspace?.id ?? "",
      eventId: event?.id ?? "",
      startsAt: new Date(Date.now() + 24 * 60 * 60_000),
      endsAt: new Date(Date.now() + 28 * 60 * 60_000),
      name: "Day 1",
    })
    .returning();
  const [attendee] = await db
    .insert(attendees)
    .values({
      workspaceId: workspace?.id ?? "",
      eventId: event?.id ?? "",
      guestlistId: guestlist?.id ?? "",
      displayNumber: 1,
      name: "Ada",
    })
    .returning();

  if (!user || !workspace || !event || !guestlist || !eventDate || !attendee) {
    throw new Error("seed failed");
  }
  return {
    userId: user.id,
    workspaceId: workspace.id,
    eventId: event.id,
    guestlistId: guestlist.id,
    eventDateId: eventDate.id,
    attendeeId: attendee.id,
  };
};

/** Inserts a second event date on the seeded event and returns its id. */
const insertEventDate = async (
  db: DbClient,
  base: { workspaceId: string; eventId: string },
): Promise<string> => {
  const [date] = await db
    .insert(eventDates)
    .values({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      startsAt: new Date(Date.now() + 48 * 60 * 60_000),
      endsAt: new Date(Date.now() + 52 * 60 * 60_000),
      name: "Day 2",
    })
    .returning();
  if (!date) throw new Error("event date seed failed");
  return date.id;
};
