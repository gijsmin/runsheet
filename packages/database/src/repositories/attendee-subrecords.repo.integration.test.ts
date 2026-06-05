import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import {
  customFields,
  events,
  guestlists,
  items,
  users,
  workspaces,
} from "../schema";
import { describeRepository } from "../test/helpers/repository-db";
import type { DbClient } from "../types";

describeRepository("attendee sub-record repositories", (ctx) => {
  it("upserts custom-field values once per (attendee, field) and lists by attendee", async () => {
    const base = await seedEventWithGuestlist(ctx.db);
    const attendee = await ctx.repos.attendees.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      guestlistId: base.guestlistId,
      displayNumber: 1,
      name: "Ada",
    });
    const [field] = await ctx.db
      .insert(customFields)
      .values({
        workspaceId: base.workspaceId,
        eventId: base.eventId,
        guestlistId: base.guestlistId,
        label: "Meal",
        key: "meal",
        type: "text",
      })
      .returning();
    if (!field) throw new Error("field seed failed");

    const created = await ctx.repos.attendeeCustomFieldValues.upsert({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      attendeeId: attendee.id,
      customFieldId: field.id,
      value: "dinner",
    });
    expect(created.value).toBe("dinner");

    const updated = await ctx.repos.attendeeCustomFieldValues.upsert({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      attendeeId: attendee.id,
      customFieldId: field.id,
      value: "lunch",
    });
    // Upsert keeps a single row per (attendee, field).
    expect(updated.id).toBe(created.id);
    expect(updated.value).toBe("lunch");

    const listed = await ctx.repos.attendeeCustomFieldValues.listByAttendeeIds({
      attendeeIds: [attendee.id],
    });
    expect(listed).toHaveLength(1);

    const deleted =
      await ctx.repos.attendeeCustomFieldValues.deleteByAttendeeAndFields({
        attendeeId: attendee.id,
        customFieldIds: [field.id],
      });
    expect(deleted).toEqual([created.id]);
    expect(
      await ctx.repos.attendeeCustomFieldValues.listByAttendeeIds({
        attendeeIds: [attendee.id],
      }),
    ).toHaveLength(0);
  });

  it("adds, updates and soft-deletes notes and batches them by attendee", async () => {
    const base = await seedEventWithGuestlist(ctx.db);
    const attendee = await ctx.repos.attendees.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      guestlistId: base.guestlistId,
      displayNumber: 1,
      name: "Ada",
    });

    expect(
      await ctx.repos.attendeeRemarks.listByAttendeeIds({ attendeeIds: [] }),
    ).toEqual([]);

    const note = await ctx.repos.attendeeRemarks.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      attendeeId: attendee.id,
      body: "first note",
    });
    const edited = await ctx.repos.attendeeRemarks.update({
      id: note.id,
      body: "edited note",
    });
    expect(edited.body).toBe("edited note");

    await ctx.repos.attendeeRemarks.softDelete({ id: note.id });
    expect(
      await ctx.repos.attendeeRemarks.listByAttendeeIds({
        attendeeIds: [attendee.id],
      }),
    ).toHaveLength(0);
    expect(
      await ctx.repos.attendeeRemarks.listByAttendeeIds({
        attendeeIds: [attendee.id],
        includeDeleted: true,
      }),
    ).toHaveLength(1);
  });

  it("enforces the related-attendees unique pair and self-link check at the DB level", async () => {
    const base = await seedEventWithGuestlist(ctx.db);
    const ada = await ctx.repos.attendees.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      guestlistId: base.guestlistId,
      displayNumber: 1,
      name: "Ada",
    });
    const grace = await ctx.repos.attendees.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      guestlistId: base.guestlistId,
      displayNumber: 2,
      name: "Grace",
    });

    await ctx.repos.relatedAttendees.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      attendeeId: ada.id,
      relatedAttendeeId: grace.id,
      relationType: "manager",
    });

    // Duplicate pair rejected by the unique index.
    await expect(
      ctx.repos.relatedAttendees.create({
        workspaceId: base.workspaceId,
        eventId: base.eventId,
        attendeeId: ada.id,
        relatedAttendeeId: grace.id,
      }),
    ).rejects.toThrow();

    // Self-link rejected by the check constraint.
    await expect(
      ctx.repos.relatedAttendees.create({
        workspaceId: base.workspaceId,
        eventId: base.eventId,
        attendeeId: ada.id,
        relatedAttendeeId: ada.id,
      }),
    ).rejects.toThrow();

    const listed = await ctx.repos.relatedAttendees.listByAttendeeIds({
      attendeeIds: [ada.id, grace.id],
    });
    const byAttendee = new Map<string, string[]>();
    for (const row of listed) {
      byAttendee.set(row.attendeeId, [
        ...(byAttendee.get(row.attendeeId) ?? []),
        row.relatedAttendeeId,
      ]);
    }
    expect(byAttendee.get(ada.id)).toEqual([grace.id]);
    expect(byAttendee.has(grace.id)).toBe(false);

    await ctx.repos.relatedAttendees.deleteByPair({
      attendeeId: ada.id,
      relatedAttendeeId: grace.id,
    });
    expect(
      await ctx.repos.relatedAttendees.listByAttendeeIds({
        attendeeIds: [ada.id],
      }),
    ).toHaveLength(0);
  });

  it("creates assigned-item rows per unit, soft-removes, and batches by attendee", async () => {
    const base = await seedEventWithGuestlist(ctx.db);
    const attendee = await ctx.repos.attendees.create({
      workspaceId: base.workspaceId,
      eventId: base.eventId,
      guestlistId: base.guestlistId,
      displayNumber: 1,
      name: "Ada",
    });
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

    expect(
      await ctx.repos.assignedItems.listByAttendeeIds({ attendeeIds: [] }),
    ).toEqual([]);

    const rows = await ctx.repos.assignedItems.createMany([
      {
        workspaceId: base.workspaceId,
        eventId: base.eventId,
        attendeeId: attendee.id,
        itemId: item.id,
      },
      {
        workspaceId: base.workspaceId,
        eventId: base.eventId,
        attendeeId: attendee.id,
        itemId: item.id,
      },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.status === "approved")).toBe(true);

    const removedId = rows[0]?.id ?? "";
    const remainingId = rows[1]?.id ?? "";
    await ctx.repos.assignedItems.softDelete({ id: removedId });
    const active = await ctx.repos.assignedItems.listByAttendeeIds({
      attendeeIds: [attendee.id],
    });
    expect(active.map((row) => row.id)).toEqual([remainingId]);

    const all = await ctx.repos.assignedItems.listByAttendeeIds({
      attendeeIds: [attendee.id],
      includeDeleted: true,
    });
    expect(all).toHaveLength(2);
    expect(all.map((row) => row.id).sort()).toEqual(
      [removedId, remainingId].sort(),
    );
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
