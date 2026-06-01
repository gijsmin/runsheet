import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import type { AttendeeStatus } from "../enums";
import { events, guestlists, users, workspaces } from "../schema";
import { describeRepository } from "../test/helpers/repository-db";
import type { DbClient } from "../types";
import { createRepositories } from ".";
import { decodeAttendeesCursor } from "./attendees.repo";

/**
 * Focused coverage for the riskiest grouped-listing logic:
 *  - deterministic grouped pagination (status -> display_number -> id) with a
 *    stable cursor that never duplicates or skips rows across status groups, and
 *  - countByStatus facet behavior (excludes filter.status; honors guestlist /
 *    search / deleted / workspace; independent of first/after).
 */
describeRepository("attendees grouped connection + facet counts", (ctx) => {
  it("paginates the grouped order deterministically with no dupes or skips across status groups", async () => {
    const a = await seedEventWithGuestlist(ctx.db);

    // Interleave display numbers across statuses so the status-group ordering
    // (pending -> approved -> declined) is exercised independently of insertion
    // order and display_number order.
    await seedAttendee(ctx.db, a, { displayNumber: 5, status: "approved" });
    await seedAttendee(ctx.db, a, { displayNumber: 2, status: "declined" });
    await seedAttendee(ctx.db, a, { displayNumber: 9, status: "pending" });
    await seedAttendee(ctx.db, a, { displayNumber: 1, status: "approved" });
    await seedAttendee(ctx.db, a, { displayNumber: 7, status: "pending" });
    await seedAttendee(ctx.db, a, { displayNumber: 3, status: "declined" });
    await seedAttendee(ctx.db, a, { displayNumber: 4, status: "approved" });

    // Expected grouped order: pending (7, 9), approved (1, 4, 5), declined (2, 3).
    const expectedOrder: Array<{
      displayNumber: number;
      status: AttendeeStatus;
    }> = [
      { displayNumber: 7, status: "pending" },
      { displayNumber: 9, status: "pending" },
      { displayNumber: 1, status: "approved" },
      { displayNumber: 4, status: "approved" },
      { displayNumber: 5, status: "approved" },
      { displayNumber: 2, status: "declined" },
      { displayNumber: 3, status: "declined" },
    ];

    // Single-page sanity: full listing matches the grouped order + totalCount.
    const full = await ctx.repos.attendees.listConnectionForEvent({
      eventId: a.eventId,
      limit: 50,
      cursor: null,
    });
    expect(full.totalCount).toBe(7);
    expect(full.hasNextPage).toBe(false);
    expect(full.rows.map((r) => r.displayNumber)).toEqual(
      expectedOrder.map((e) => e.displayNumber),
    );

    // Walk 2 rows at a time and assert the concatenated sequence equals the
    // grouped order exactly (no dupes, no skips, stable across group boundaries).
    const collected: string[] = [];
    let after: string | null = null;
    for (let guard = 0; guard < 10; guard++) {
      const page = await ctx.repos.attendees.listConnectionForEvent({
        eventId: a.eventId,
        limit: 2,
        cursor: after ? decodeAttendeesCursor(after) : null,
      });
      // totalCount is independent of paging.
      expect(page.totalCount).toBe(7);
      for (const row of page.rows) collected.push(row.id);
      if (!page.hasNextPage) {
        after = null;
        break;
      }
      after = page.endCursor;
      expect(after).not.toBeNull();
    }
    expect(after).toBeNull();

    expect(collected.length).toBe(7);
    expect(new Set(collected).size).toBe(7);
    const byId = new Map(full.rows.map((r) => [r.id, r.displayNumber]));
    expect(collected.map((id) => byId.get(id))).toEqual(
      expectedOrder.map((e) => e.displayNumber),
    );
  });

  it("breaks ties on id when status and display_number collide across events would not, and stays stable", async () => {
    // display_number is unique per event, so to exercise the id tie-breaker we
    // assert the cursor encodes the full tuple and the final ordering is stable
    // when statuses + numbers match within a group.
    const a = await seedEventWithGuestlist(ctx.db);
    const first = await seedAttendee(ctx.db, a, {
      displayNumber: 1,
      status: "approved",
    });
    const second = await seedAttendee(ctx.db, a, {
      displayNumber: 2,
      status: "approved",
    });

    const page = await ctx.repos.attendees.listConnectionForEvent({
      eventId: a.eventId,
      limit: 1,
      cursor: null,
    });
    expect(page.rows.map((r) => r.id)).toEqual([first.id]);
    const decoded = decodeAttendeesCursor(page.endCursor ?? "");
    expect(decoded).toEqual({
      statusOrder: 1, // approved
      displayNumber: 1,
      id: first.id,
    });

    const next = await ctx.repos.attendees.listConnectionForEvent({
      eventId: a.eventId,
      limit: 1,
      cursor: decoded,
    });
    expect(next.rows.map((r) => r.id)).toEqual([second.id]);
  });

  it("returns facet counts that exclude filter.status but honor the other filters", async () => {
    const a = await seedEventWithGuestlist(ctx.db);
    const otherGuestlist = await seedGuestlist(ctx.db, a, "VIP");

    // Crew guestlist: 2 pending, 1 approved, 1 declined, 1 soft-deleted approved.
    await seedAttendee(ctx.db, a, { displayNumber: 1, status: "pending" });
    await seedAttendee(ctx.db, a, {
      displayNumber: 2,
      status: "pending",
      name: "Searchable Sam",
    });
    await seedAttendee(ctx.db, a, { displayNumber: 3, status: "approved" });
    await seedAttendee(ctx.db, a, { displayNumber: 4, status: "declined" });
    const deleted = await seedAttendee(ctx.db, a, {
      displayNumber: 5,
      status: "approved",
    });
    await ctx.repos.attendees.softDelete({ id: deleted.id });

    // VIP guestlist: 1 pending (must be excluded by the guestlist filter below).
    await seedAttendee(ctx.db, a, {
      displayNumber: 6,
      status: "pending",
      guestlistId: otherGuestlist,
    });

    const toMap = (rows: Array<{ status: AttendeeStatus; count: number }>) =>
      new Map(rows.map((r) => [r.status, r.count]));

    // No status filter: counts the whole (non-deleted) event by status.
    const all = toMap(
      await ctx.repos.attendees.countByStatus({ eventId: a.eventId }),
    );
    expect(all.get("pending")).toBe(3); // 2 crew + 1 vip
    expect(all.get("approved")).toBe(1); // deleted one excluded
    expect(all.get("declined")).toBe(1);

    // Status filter is EXCLUDED from the facet: filtering by approved must not
    // collapse the counts to just the approved group.
    const facetWhileApproved = toMap(
      await ctx.repos.attendees.countByStatus({
        eventId: a.eventId,
        filter: { status: "approved" },
      }),
    );
    expect(facetWhileApproved.get("pending")).toBe(3);
    expect(facetWhileApproved.get("approved")).toBe(1);
    expect(facetWhileApproved.get("declined")).toBe(1);

    // Guestlist filter is honored (VIP pending dropped) while status is excluded.
    const crewFacet = toMap(
      await ctx.repos.attendees.countByStatus({
        eventId: a.eventId,
        filter: { guestlistId: a.guestlistId, status: "declined" },
      }),
    );
    expect(crewFacet.get("pending")).toBe(2);
    expect(crewFacet.get("approved")).toBe(1);
    expect(crewFacet.get("declined")).toBe(1);

    // includeDeleted brings the soft-deleted approved row back into the facet.
    const withDeleted = toMap(
      await ctx.repos.attendees.countByStatus({
        eventId: a.eventId,
        filter: { guestlistId: a.guestlistId, includeDeleted: true },
      }),
    );
    expect(withDeleted.get("approved")).toBe(2);

    // Search is honored and applied alongside the excluded status filter.
    const searchFacet = toMap(
      await ctx.repos.attendees.countByStatus({
        eventId: a.eventId,
        filter: { search: "searchable", status: "approved" },
      }),
    );
    expect(searchFacet.get("pending")).toBe(1);
    expect(searchFacet.get("approved") ?? 0).toBe(0);
    expect(searchFacet.get("declined") ?? 0).toBe(0);
  });

  it("scopes facet counts to the event/workspace and is independent of first/after", async () => {
    const a = await seedEventWithGuestlist(ctx.db);
    const b = await seedEventWithGuestlist(ctx.db);

    await seedAttendee(ctx.db, a, { displayNumber: 1, status: "pending" });
    await seedAttendee(ctx.db, a, { displayNumber: 2, status: "approved" });
    // Different event + workspace; must never bleed into event a's facet.
    await seedAttendee(ctx.db, b, { displayNumber: 1, status: "pending" });
    await seedAttendee(ctx.db, b, { displayNumber: 2, status: "declined" });

    const counts = await ctx.repos.attendees.countByStatus({
      eventId: a.eventId,
    });
    const byStatus = new Map(counts.map((r) => [r.status, r.count]));
    expect(byStatus.get("pending")).toBe(1);
    expect(byStatus.get("approved")).toBe(1);
    expect(byStatus.get("declined") ?? 0).toBe(0);

    // Counts are independent of pagination: a tiny first page yields the same facet.
    const page = await ctx.repos.attendees.listConnectionForEvent({
      eventId: a.eventId,
      limit: 1,
      cursor: null,
    });
    expect(page.totalCount).toBe(2);
    const countsAfterPaging = await ctx.repos.attendees.countByStatus({
      eventId: a.eventId,
    });
    expect(new Map(countsAfterPaging.map((r) => [r.status, r.count]))).toEqual(
      byStatus,
    );
  });
});

type SeededEvent = {
  workspaceId: string;
  eventId: string;
  guestlistId: string;
};

const seedAttendee = (
  db: DbClient,
  seeded: SeededEvent,
  args: {
    displayNumber: number;
    status: AttendeeStatus;
    name?: string;
    guestlistId?: string;
  },
) => {
  const repos = createRepositories(db);
  return repos.attendees.create({
    workspaceId: seeded.workspaceId,
    eventId: seeded.eventId,
    guestlistId: args.guestlistId ?? seeded.guestlistId,
    displayNumber: args.displayNumber,
    name: args.name ?? `Attendee ${args.displayNumber}`,
    status: args.status,
  });
};

const seedGuestlist = async (
  db: DbClient,
  seeded: SeededEvent,
  prefix: string,
): Promise<string> => {
  const [guestlist] = await db
    .insert(guestlists)
    .values({
      workspaceId: seeded.workspaceId,
      eventId: seeded.eventId,
      name: prefix,
      slug: `${prefix.toLowerCase()}-${randomUUID()}`,
      codePrefix: prefix,
      sortOrder: 1,
    })
    .returning();
  if (!guestlist) throw new Error("guestlist seed failed");
  return guestlist.id;
};

const seedEventWithGuestlist = async (db: DbClient): Promise<SeededEvent> => {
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
    workspaceId: workspace.id,
    eventId: event.id,
    guestlistId: guestlist.id,
  };
};
