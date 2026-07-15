import { randomUUID } from "node:crypto";
import { toWorkspaceSlugBase } from "@runsheet/validation";
import { and, eq, inArray } from "drizzle-orm";
import {
  type AssignedItemStatus,
  assignedItems as assignedItemsTable,
  attendeeCustomFieldValues as attendeeCustomFieldValuesTable,
  attendeeDates as attendeeDatesTable,
  attendeeRemarks as attendeeRemarksTable,
  attendees as attendeesTable,
  type CustomFieldOption,
  checkIns as checkInsTable,
  customFields as customFieldsTable,
  eventDates as eventDatesTable,
  events as eventsTable,
  guestlists as guestlistsTable,
  type ItemQuantityLimitMode,
  items as itemsTable,
  relatedAttendees as relatedAttendeesTable,
} from "../../index";
import { activity } from "./activity";
import {
  type AssignmentRow,
  buildAssignmentRows,
  type SeedAttendeeInfo,
  type SeedItemInfo,
} from "./assignments";
import {
  ACTIVE_STATUS_WEIGHTS,
  ARCHIVED_STATUS_WEIGHTS,
  attendeeName,
  DRAFT_STATUS_WEIGHTS,
  pickDateRefs,
  pickRelationType,
  pickRemarkBodies,
  pickStatus,
  type StatusWeights,
  uniqueEmail,
} from "./attendees";
import { backdate } from "./backdate";
import type {
  CustomFieldBlueprint,
  CustomFieldValue,
  EventBlueprint,
  ItemBlueprint,
  NamedAttendeeBlueprint,
} from "./blueprint";
import { atTime } from "./calendar";
import type { SeedContext } from "./context";
import { generateCustomFieldValue } from "./custom-values";

const DAY_MS = 24 * 60 * 60 * 1000;
const BUCKETS = 8;

const briefingDemoCustomValue = (key: string): CustomFieldValue | undefined => {
  switch (key) {
    case "company":
      return "Min Development";
    case "role":
      return "Guest";
    case "dietary":
      return "Vegetarian";
    default:
      return undefined;
  }
};

const toOptions = (
  values: readonly string[] | undefined,
): CustomFieldOption[] | undefined =>
  values?.map((value, sortOrder) => ({ value, label: value, sortOrder }));

const quantityFor = (
  limit: ItemBlueprint["limit"],
): { mode: ItemQuantityLimitMode; total?: number } =>
  limit.mode === "total"
    ? { mode: "total", total: limit.total }
    : { mode: limit.mode };

const bucketTime = (startMs: number, endMs: number, b: number): Date =>
  new Date(startMs + ((endMs - startMs) * b) / Math.max(1, BUCKETS - 1));

/** Builds one event end-to-end from its blueprint: dates, guestlists + custom
 * fields, items (with date/guestlist wiring + limits), attendees + custom-field
 * values, item assignments, and a backdated activity feed. Idempotent: skips an
 * event whose slug already exists in the workspace. */
export const seedEvent = async (
  ctx: SeedContext,
  bp: EventBlueprint,
): Promise<void> => {
  const { db, repos, clock, faker, workspaceId, actor } = ctx;
  faker.seed(hashRef(bp.ref));

  const slug = toWorkspaceSlugBase(bp.name);
  const existing = await repos.events.findNonDeletedByWorkspaceAndSlug({
    workspaceId,
    slug,
  });
  if (existing) return;

  // --- Event ---------------------------------------------------------------
  const createdAt = clock.set(
    new Date(Date.now() - bp.createdDaysAgo * DAY_MS),
  );
  const event = await repos.events.create({
    workspaceId,
    name: bp.name,
    slug,
    timezone: bp.timezone,
    status: bp.status,
    createdBy: actor.userId,
    ...(bp.location ? { location: bp.location } : {}),
  });
  await backdate(db, eventsTable, [event.id], createdAt);
  if (bp.status === "archived" && bp.archivedDaysAgo !== undefined) {
    const archivedAt = new Date(Date.now() - bp.archivedDaysAgo * DAY_MS);
    await db
      .update(eventsTable)
      .set({ archivedAt })
      .where(inArray(eventsTable.id, [event.id]));
  }
  await activity.eventCreated(ctx, { eventId: event.id, name: bp.name });

  // --- Event dates ---------------------------------------------------------
  clock.advance({ days: 1 });
  const dateIdByRef = new Map<string, string>();
  for (const date of bp.dates) {
    const at = clock.advance({ hours: 1 });
    const row = await repos.eventDates.create({
      workspaceId,
      eventId: event.id,
      startsAt: date.startsAt,
      endsAt: date.endsAt,
      name: date.name,
      isShowDay: date.isShowDay,
      createdBy: actor.userId,
    });
    dateIdByRef.set(date.ref, row.id);
    await backdate(db, eventDatesTable, [row.id], at);
    await activity.eventDateCreated(ctx, {
      eventId: event.id,
      eventDateId: row.id,
      name: date.name,
      startsAt: date.startsAt,
      endsAt: date.endsAt,
      isShowDay: date.isShowDay,
    });
  }
  const allDateIds = [...dateIdByRef.values()];
  const showDateRefs = bp.dates.filter((d) => d.isShowDay).map((d) => d.ref);

  // --- Guestlists + custom fields -----------------------------------------
  clock.advance({ days: 1 });
  const guestlistIdByRef = new Map<string, string>();
  const fieldsByGuestlistId = new Map<
    string,
    Array<{ id: string; bp: CustomFieldBlueprint }>
  >();
  let guestlistSort = 0;
  for (const gl of bp.guestlists) {
    const at = clock.advance({ hours: 2 });
    const guestlist = await repos.guestlists.create({
      workspaceId,
      eventId: event.id,
      name: gl.name,
      slug: toWorkspaceSlugBase(gl.name),
      codePrefix: gl.codePrefix,
      sortOrder: guestlistSort++,
      color: gl.color,
      createdBy: actor.userId,
    });
    guestlistIdByRef.set(gl.ref, guestlist.id);
    await backdate(db, guestlistsTable, [guestlist.id], at);
    await activity.guestlistCreated(ctx, {
      eventId: event.id,
      guestlistId: guestlist.id,
      name: gl.name,
    });

    const fields = [...bp.customFields, ...(gl.extraCustomFields ?? [])];
    const created: Array<{ id: string; bp: CustomFieldBlueprint }> = [];
    let fieldSort = 0;
    for (const field of fields) {
      const fieldAt = clock.advance({ minutes: 20 });
      const options = toOptions(field.options);
      const row = await repos.customFields.create({
        workspaceId,
        eventId: event.id,
        guestlistId: guestlist.id,
        label: field.label,
        key: field.key,
        type: field.type,
        sortOrder: fieldSort++,
        createdBy: actor.userId,
        ...(field.required ? { required: field.required } : {}),
        ...(field.sticky ? { sticky: field.sticky } : {}),
        ...(field.portalEditable
          ? { portalEditable: field.portalEditable }
          : {}),
        ...(options ? { options } : {}),
      });
      created.push({ id: row.id, bp: field });
      await backdate(db, customFieldsTable, [row.id], fieldAt);
      await activity.customFieldCreated(ctx, {
        eventId: event.id,
        guestlistId: guestlist.id,
        customFieldId: row.id,
        label: field.label,
      });
    }
    fieldsByGuestlistId.set(guestlist.id, created);
  }

  // --- Items (with date / guestlist wiring + limits) -----------------------
  clock.advance({ days: 1 });
  const itemsByName = new Map<string, SeedItemInfo>();
  for (const item of bp.items) {
    const at = clock.advance({ hours: 3 });
    const appliesToMode =
      item.dates === "none" ? "not_date_specific" : "specific_dates";
    const quantity = quantityFor(item.limit);
    const created = await repos.items.create({
      workspaceId,
      eventId: event.id,
      name: item.name,
      category: item.category,
      appliesToMode,
      assignmentScope: item.assignmentScope,
      quantityLimitMode: quantity.mode,
      createdBy: actor.userId,
      ...(quantity.total !== undefined
        ? { quantityLimit: quantity.total }
        : {}),
      ...(item.color ? { color: item.color } : {}),
      ...(item.icon ? { icon: item.icon } : {}),
      ...(item.description ? { description: item.description } : {}),
    });
    await backdate(db, itemsTable, [created.id], at);

    const dateIds =
      item.dates === "none"
        ? []
        : item.dates === "all"
          ? allDateIds
          : item.dates
              .map((ref) => dateIdByRef.get(ref))
              .filter((id): id is string => id !== undefined);
    if (appliesToMode === "specific_dates" && dateIds.length > 0) {
      await repos.itemDates.replaceForItem({
        workspaceId,
        itemId: created.id,
        eventDateIds: dateIds,
      });
      if (item.limit.mode === "per_date") {
        await repos.itemDateLimits.replaceForItem({
          workspaceId,
          itemId: created.id,
          limits: dateIds.map((eventDateId) => ({
            eventDateId,
            limit: item.limit.mode === "per_date" ? item.limit.perDate : 0,
          })),
        });
      }
    }
    const guestlistIds = item.guestlistRefs
      .map((ref) => guestlistIdByRef.get(ref))
      .filter((id): id is string => id !== undefined);
    await repos.itemGuestlists.replaceForItem({
      workspaceId,
      itemId: created.id,
      guestlistIds,
    });

    await activity.itemCreated(ctx, {
      eventId: event.id,
      itemId: created.id,
      name: item.name,
    });

    itemsByName.set(item.name, {
      id: created.id,
      name: item.name,
      category: item.category,
      appliesToMode,
      dateIds,
      targetGuestlistRefs:
        item.guestlistRefs.length > 0 ? new Set(item.guestlistRefs) : null,
      limitMode: quantity.mode,
    });
  }

  // --- Attendees + custom-field values -------------------------------------
  const weights: StatusWeights =
    bp.status === "archived"
      ? ARCHIVED_STATUS_WEIGHTS
      : bp.status === "draft"
        ? DRAFT_STATUS_WEIGHTS
        : ACTIVE_STATUS_WEIGHTS;
  const totalAttendees = bp.guestlists.reduce(
    (sum, gl) => sum + gl.attendeeCount + (gl.namedAttendees?.length ?? 0),
    0,
  );
  // Attendees trickle in after the ~6-day setup and up to "now" — except an
  // archived event, whose attendees must predate its archival.
  const setupDays = Math.min(6, Math.max(1, bp.createdDaysAgo - 1));
  const windowStartMs = Date.now() - (bp.createdDaysAgo - setupDays) * DAY_MS;
  const windowEndMs =
    bp.status === "archived" && bp.archivedDaysAgo !== undefined
      ? Date.now() - (bp.archivedDaysAgo + 1) * DAY_MS
      : Date.now() - 2 * DAY_MS;

  const usedEmails = new Set<string>();
  const attendeeInfos: SeedAttendeeInfo[] = [];
  const valueRows: (typeof attendeeCustomFieldValuesTable.$inferInsert)[] = [];
  const dateLinkRows: (typeof attendeeDatesTable.$inferInsert)[] = [];
  const remarkRows: (typeof attendeeRemarksTable.$inferInsert)[] = [];
  const bucketAttendeeIds: string[][] = Array.from(
    { length: BUCKETS },
    () => [],
  );
  const namedInfoByName = new Map<string, NamedSeedInfo>();
  let displayNumber = 1;
  let globalIndex = 0;

  for (const gl of bp.guestlists) {
    const guestlistId = guestlistIdByRef.get(gl.ref);
    if (!guestlistId) continue;
    const fields = fieldsByGuestlistId.get(guestlistId) ?? [];
    // Named demo attendees first (stable display numbers), then the faker fill.
    const entries: (NamedAttendeeBlueprint | undefined)[] = [
      ...(gl.namedAttendees ?? []),
      ...Array.from({ length: gl.attendeeCount }, () => undefined),
    ];
    for (const entry of entries) {
      const bucket =
        totalAttendees <= 1
          ? 0
          : Math.min(
              BUCKETS - 1,
              Math.floor((globalIndex / totalAttendees) * BUCKETS),
            );
      const at = bucketTime(windowStartMs, windowEndMs, bucket);
      const isBriefingDemo =
        bp.ref === "festival" && globalIndex === 0 && !entry;
      const name =
        entry?.name ?? (isBriefingDemo ? "Gijs Min" : attendeeName(faker));
      const email =
        entry?.email ??
        (isBriefingDemo
          ? "gijs@example.com"
          : uniqueEmail(name, globalIndex, usedEmails));
      if (entry?.email || isBriefingDemo) usedEmails.add(email);
      const status =
        entry?.status ??
        (isBriefingDemo ? "approved" : pickStatus(faker, weights));
      const forceAll = globalIndex < 2; // showcase attendees attend everything
      const dateRefs = entry
        ? [...entry.dateRefs]
        : pickDateRefs(faker, {
            allRefs: bp.dates.map((d) => d.ref),
            showRefs: showDateRefs,
            role: gl.ref,
            forceAll,
          });
      const dateIds = dateRefs
        .map((ref) => dateIdByRef.get(ref))
        .filter((id): id is string => id !== undefined);

      const attendee = await repos.attendees.create({
        workspaceId,
        eventId: event.id,
        guestlistId,
        displayNumber: displayNumber++,
        name,
        email,
        status,
        createdBy: actor.userId,
      });
      bucketAttendeeIds[bucket]?.push(attendee.id);
      attendeeInfos.push({
        id: attendee.id,
        guestlistRef: gl.ref,
        status,
        dateIds,
        createdAt: at,
      });
      if (entry) {
        namedInfoByName.set(entry.name, {
          attendeeId: attendee.id,
          entry,
          createdAt: at,
        });
      }

      for (const eventDateId of dateIds) {
        dateLinkRows.push({
          workspaceId,
          attendeeId: attendee.id,
          eventDateId,
        });
      }
      for (const field of fields) {
        const explicit = entry?.customValues?.[field.bp.key];
        const value =
          explicit ??
          (isBriefingDemo
            ? briefingDemoCustomValue(field.bp.key)
            : undefined) ??
          generateCustomFieldValue(faker, field.bp);
        if (value === undefined) continue;
        valueRows.push({
          workspaceId,
          eventId: event.id,
          attendeeId: attendee.id,
          customFieldId: field.id,
          value,
          createdBy: actor.userId,
          createdAt: at,
          updatedAt: at,
        });
      }
      const remarkBodies = entry
        ? (entry.remarks ?? [])
        : pickRemarkBodies(faker);
      for (const body of remarkBodies) {
        const remarkAt = new Date(
          Math.min(at.getTime() + 6 * 3_600_000, windowEndMs),
        );
        remarkRows.push({
          workspaceId,
          eventId: event.id,
          attendeeId: attendee.id,
          body,
          createdBy: actor.userId,
          createdAt: remarkAt,
          updatedAt: remarkAt,
        });
      }

      await activity.attendeeCreated(ctx, {
        eventId: event.id,
        attendeeId: attendee.id,
        guestlistId,
        at,
      });
      if (dateIds.length > 0) {
        await activity.attendeeDatesUpdated(ctx, {
          eventId: event.id,
          attendeeId: attendee.id,
          eventDateIds: dateIds,
          at: new Date(at.getTime() + 60_000),
        });
      }
      if (
        status === "declined" ||
        (status === "approved" && globalIndex % 11 === 0)
      ) {
        await activity.attendeeStatusChanged(ctx, {
          eventId: event.id,
          attendeeId: attendee.id,
          fromStatus: "pending",
          toStatus: status,
          at: new Date(at.getTime() + 120_000),
        });
      }
      globalIndex++;
    }
  }

  // Backdate attendees (per bucket) and bulk-insert dates + custom values.
  for (let b = 0; b < BUCKETS; b++) {
    const ids = bucketAttendeeIds[b];
    if (ids && ids.length > 0) {
      await backdate(
        db,
        attendeesTable,
        ids,
        bucketTime(windowStartMs, windowEndMs, b),
      );
    }
  }
  await insertChunked(db, attendeeDatesTable, dateLinkRows);
  await insertChunked(db, attendeeCustomFieldValuesTable, valueRows);

  // Remarks (~75% of attendees), backdated, then surfaced in the activity feed.
  for (let i = 0; i < remarkRows.length; i += CHUNK) {
    const chunk = remarkRows.slice(i, i + CHUNK);
    if (chunk.length === 0) continue;
    const inserted = await db
      .insert(attendeeRemarksTable)
      .values(chunk)
      .returning({
        id: attendeeRemarksTable.id,
        attendeeId: attendeeRemarksTable.attendeeId,
        createdAt: attendeeRemarksTable.createdAt,
      });
    for (const remark of inserted) {
      await activity.attendeeRemarkAdded(ctx, {
        eventId: event.id,
        attendeeId: remark.attendeeId,
        remarkId: remark.id,
        at: remark.createdAt,
      });
    }
  }

  // Related attendees: connect ~75% of attendees in disjoint pairs. Both
  // directions are inserted (the read side lists only rows where attendee_id is
  // the viewer) so each side sees the connection. Backdated + surfaced in the feed.
  // Named attendees only carry the relations their blueprint declares.
  const namedIds = new Set(
    [...namedInfoByName.values()].map((info) => info.attendeeId),
  );
  const relatedRows: (typeof relatedAttendeesTable.$inferInsert)[] = [];
  const shuffled = faker.helpers.shuffle(
    attendeeInfos.filter((info) => !namedIds.has(info.id)),
  );
  const connectCount = Math.floor(shuffled.length * 0.75);
  for (let i = 0; i + 1 < connectCount; i += 2) {
    const a = shuffled[i];
    const b = shuffled[i + 1];
    if (!a || !b) continue;
    const relationType = pickRelationType(faker);
    const linkAt = new Date(
      Math.min(
        Math.max(a.createdAt.getTime(), b.createdAt.getTime()) + 3_600_000,
        windowEndMs,
      ),
    );
    for (const [from, to] of [
      [a, b],
      [b, a],
    ] as const) {
      relatedRows.push({
        workspaceId,
        eventId: event.id,
        attendeeId: from.id,
        relatedAttendeeId: to.id,
        relationType,
        createdBy: actor.userId,
        createdAt: linkAt,
        updatedAt: linkAt,
      });
    }
  }
  for (let i = 0; i < relatedRows.length; i += CHUNK) {
    const chunk = relatedRows.slice(i, i + CHUNK);
    if (chunk.length === 0) continue;
    const inserted = await db
      .insert(relatedAttendeesTable)
      .values(chunk)
      .returning({
        attendeeId: relatedAttendeesTable.attendeeId,
        relatedAttendeeId: relatedAttendeesTable.relatedAttendeeId,
        createdAt: relatedAttendeesTable.createdAt,
      });
    for (const relation of inserted) {
      await activity.attendeeRelatedAdded(ctx, {
        eventId: event.id,
        attendeeId: relation.attendeeId,
        relatedAttendeeId: relation.relatedAttendeeId,
        at: relation.createdAt,
      });
    }
  }

  // --- Item assignments ----------------------------------------------------
  const assignmentRows = buildAssignmentRows(faker, {
    workspaceId,
    eventId: event.id,
    createdBy: actor.userId,
    attendees: attendeeInfos.filter((info) => !namedIds.has(info.id)),
    itemsByName,
    guestlistItemNames: new Map(
      bp.guestlists.map((gl) => [gl.ref, gl.itemNames]),
    ),
  });
  await createAssignmentsBackdated(ctx, assignmentRows, {
    startMs: windowStartMs + (windowEndMs - windowStartMs) / 2,
    endMs: windowEndMs,
  });

  // --- Named-attendee extras (relations, check-ins, explicit assignments) ---
  await seedNamedAttendeeExtras(ctx, {
    bp,
    eventId: event.id,
    named: namedInfoByName,
    itemsByName,
    dateIdByRef,
    windowEndMs,
  });

  // --- Assigned-item activity showcase (festival only) ---------------------
  if (bp.ref === "festival") {
    await seedAssignedItemDemo(ctx, {
      eventId: event.id,
      attendee: attendeeInfos[1],
      backstage: itemsByName.get("Backstage Wristband"),
    });
    await seedBriefingDemoAssignedItems(ctx, {
      eventId: event.id,
      attendee: attendeeInfos[0],
      itemsByName,
      dateIdByRef,
    });
  }
};

// --- helpers ---------------------------------------------------------------

const hashRef = (ref: string): number => {
  let h = 2166136261;
  for (let i = 0; i < ref.length; i++) {
    h ^= ref.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const CHUNK = 500;

const insertChunked = async (
  db: SeedContext["db"],
  // biome-ignore lint/suspicious/noExplicitAny: generic chunked insert over a schema table
  table: any,
  rows: readonly unknown[],
): Promise<void> => {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    if (chunk.length > 0) await db.insert(table).values(chunk);
  }
};

const createAssignmentsBackdated = async (
  ctx: SeedContext,
  rows: readonly AssignmentRow[],
  window: { startMs: number; endMs: number },
): Promise<void> => {
  if (rows.length === 0) return;
  const created = await ctx.repos.assignedItems.createMany(rows);
  const buckets: string[][] = Array.from({ length: BUCKETS }, () => []);
  created.forEach((row, i) => {
    const b = Math.min(BUCKETS - 1, Math.floor((i / created.length) * BUCKETS));
    buckets[b]?.push(row.id);
  });
  for (let b = 0; b < BUCKETS; b++) {
    const ids = buckets[b];
    if (ids && ids.length > 0) {
      await backdate(
        ctx.db,
        assignedItemsTable,
        ids,
        bucketTime(window.startMs, window.endMs, b),
      );
    }
  }
};

type NamedSeedInfo = {
  attendeeId: string;
  entry: NamedAttendeeBlueprint;
  createdAt: Date;
};

/**
 * Seeds what a named demo attendee declares beyond its base row: relations to
 * other named attendees (both directions, like the random pass), check-ins at
 * fixed local times on their event dates, and explicit item assignments (one
 * row per unit) with per-unit issuing — all backdated and surfaced in the
 * activity feed.
 */
const seedNamedAttendeeExtras = async (
  ctx: SeedContext,
  args: {
    bp: EventBlueprint;
    eventId: string;
    named: ReadonlyMap<string, NamedSeedInfo>;
    itemsByName: ReadonlyMap<string, SeedItemInfo>;
    dateIdByRef: ReadonlyMap<string, string>;
    windowEndMs: number;
  },
): Promise<void> => {
  const { bp, eventId, named, itemsByName, dateIdByRef, windowEndMs } = args;

  for (const info of named.values()) {
    const { entry, attendeeId } = info;

    for (const rel of entry.related ?? []) {
      const target = named.get(rel.name);
      if (!target) continue;
      const linkAt = new Date(
        Math.min(
          Math.max(info.createdAt.getTime(), target.createdAt.getTime()) +
            3_600_000,
          windowEndMs,
        ),
      );
      for (const [fromId, toId] of [
        [attendeeId, target.attendeeId],
        [target.attendeeId, attendeeId],
      ] as const) {
        await ctx.db.insert(relatedAttendeesTable).values({
          workspaceId: ctx.workspaceId,
          eventId,
          attendeeId: fromId,
          relatedAttendeeId: toId,
          relationType: rel.relationType,
          createdBy: ctx.actor.userId,
          createdAt: linkAt,
          updatedAt: linkAt,
        });
        await activity.attendeeRelatedAdded(ctx, {
          eventId,
          attendeeId: fromId,
          relatedAttendeeId: toId,
          at: linkAt,
        });
      }
    }

    // Check-ins at fixed local times on the attendee's event dates.
    let firstCheckInAt: Date | undefined;
    for (const ci of entry.checkIns ?? []) {
      const eventDateId = dateIdByRef.get(ci.dateRef);
      const date = bp.dates.find((d) => d.ref === ci.dateRef);
      if (!eventDateId || !date) continue;
      const at = atTime(date.startsAt, ci.hour, ci.minute ?? 0);
      firstCheckInAt ??= at;
      const row = await ctx.repos.checkIns.create({
        workspaceId: ctx.workspaceId,
        eventId,
        attendeeId,
        eventDateId,
        checkedInAt: at,
        checkedInByActorType: "user",
        checkedInByActorId: ctx.actor.userId,
      });
      await backdate(ctx.db, checkInsTable, [row.id], at);
      await activity.checkInPerformed(ctx, {
        eventId,
        attendeeId,
        checkInId: row.id,
        eventDateId,
        at,
      });
    }

    // Explicit assignments: one row per unit, then issue the first N units.
    for (const assignment of entry.assignments ?? []) {
      const item = itemsByName.get(assignment.itemName);
      if (!item) continue;
      const eventDateId = assignment.dateRef
        ? (dateIdByRef.get(assignment.dateRef) ?? null)
        : null;
      const assignedAt = new Date(
        Math.min(info.createdAt.getTime() + 2 * 3_600_000, windowEndMs),
      );
      const rows = await ctx.repos.assignedItems.createMany(
        Array.from({ length: assignment.quantity ?? 1 }, () => ({
          workspaceId: ctx.workspaceId,
          eventId,
          attendeeId,
          itemId: item.id,
          eventDateId,
          status: assignment.status ?? "approved",
          createdBy: ctx.actor.userId,
        })),
      );
      await backdate(
        ctx.db,
        assignedItemsTable,
        rows.map((r) => r.id),
        assignedAt,
      );
      const issueCount = assignment.issuedQuantity ?? 0;
      if (issueCount > 0) {
        await ctx.repos.assignedItems.issueByIds({
          ids: rows.slice(0, issueCount).map((r) => r.id),
          issuedByActorType: "user",
          issuedByActorId: ctx.actor.userId,
          issueSource: firstCheckInAt ? "check_in" : "internal",
          issuedAt:
            firstCheckInAt ?? new Date(assignedAt.getTime() + 3_600_000),
        });
      }
    }
  }
};

const seedBriefingDemoAssignedItems = async (
  ctx: SeedContext,
  args: {
    eventId: string;
    attendee: SeedAttendeeInfo | undefined;
    itemsByName: ReadonlyMap<string, SeedItemInfo>;
    dateIdByRef: ReadonlyMap<string, string>;
  },
): Promise<void> => {
  const { attendee, eventId, itemsByName, dateIdByRef } = args;
  const sat = dateIdByRef.get("sat");
  const sun = dateIdByRef.get("sun");
  const meal = itemsByName.get("Crew meal");
  const vip = itemsByName.get("VIP Wristband");
  const parking = itemsByName.get("Parking pass");
  const drink = itemsByName.get("Drink tokens");
  if (!attendee || !sat || !sun || !meal || !vip || !parking || !drink) return;

  const deletedAt = new Date(Date.now() - 3 * DAY_MS);
  await ctx.db
    .update(assignedItemsTable)
    .set({ deletedAt, updatedAt: deletedAt })
    .where(
      and(
        eq(assignedItemsTable.eventId, eventId),
        eq(assignedItemsTable.attendeeId, attendee.id),
      ),
    );

  const rows = await ctx.repos.assignedItems.createMany([
    {
      workspaceId: ctx.workspaceId,
      eventId,
      attendeeId: attendee.id,
      itemId: meal.id,
      eventDateId: sat,
      status: "approved",
      createdBy: ctx.actor.userId,
    },
    {
      workspaceId: ctx.workspaceId,
      eventId,
      attendeeId: attendee.id,
      itemId: vip.id,
      eventDateId: sun,
      status: "approved",
      createdBy: ctx.actor.userId,
    },
    {
      workspaceId: ctx.workspaceId,
      eventId,
      attendeeId: attendee.id,
      itemId: parking.id,
      eventDateId: sun,
      status: "approved",
      createdBy: ctx.actor.userId,
    },
    {
      workspaceId: ctx.workspaceId,
      eventId,
      attendeeId: attendee.id,
      itemId: drink.id,
      eventDateId: null,
      status: "approved",
      createdBy: ctx.actor.userId,
    },
    {
      workspaceId: ctx.workspaceId,
      eventId,
      attendeeId: attendee.id,
      itemId: drink.id,
      eventDateId: null,
      status: "approved",
      createdBy: ctx.actor.userId,
    },
  ]);

  const baseAt = new Date(Date.now() - 2 * DAY_MS);
  for (const [index, row] of rows.entries()) {
    await backdate(
      ctx.db,
      assignedItemsTable,
      [row.id],
      new Date(baseAt.getTime() + index * 1000),
    );
  }
};

const seedAssignedItemDemo = async (
  ctx: SeedContext,
  args: {
    eventId: string;
    attendee: SeedAttendeeInfo | undefined;
    backstage: SeedItemInfo | undefined;
  },
): Promise<void> => {
  const { attendee, backstage, eventId } = args;
  if (!attendee || !backstage) return;
  const at = new Date(Date.now() - 3 * DAY_MS);
  const statuses: AssignedItemStatus[] = [
    "approved",
    "pending",
    "declined",
    "revoked",
  ];
  const rows = await ctx.repos.assignedItems.createMany(
    statuses.map((status) => ({
      workspaceId: ctx.workspaceId,
      eventId,
      attendeeId: attendee.id,
      itemId: backstage.id,
      eventDateId: null,
      status,
      createdBy: ctx.actor.userId,
    })),
  );
  await backdate(
    ctx.db,
    assignedItemsTable,
    rows.map((r) => r.id),
    at,
  );

  const groupId = randomUUID();
  for (const row of rows) {
    await activity.assignedItem(ctx, {
      eventId,
      attendeeId: attendee.id,
      assignedItemId: row.id,
      itemId: backstage.id,
      itemName: backstage.name,
      eventDateId: null,
      groupId,
      type: "assigned_item.created",
      status: row.status,
      at,
    });
  }
  const verbAt = new Date(at.getTime() + 3_600_000);
  const byStatus = (s: AssignedItemStatus) => rows.find((r) => r.status === s);
  const approved = byStatus("approved");
  if (approved) {
    await activity.assignedItem(ctx, {
      eventId,
      attendeeId: attendee.id,
      assignedItemId: approved.id,
      itemId: backstage.id,
      itemName: backstage.name,
      eventDateId: null,
      groupId: randomUUID(),
      type: "assigned_item.approved",
      at: verbAt,
    });
  }
  const declined = byStatus("declined");
  if (declined) {
    await activity.assignedItem(ctx, {
      eventId,
      attendeeId: attendee.id,
      assignedItemId: declined.id,
      itemId: backstage.id,
      itemName: backstage.name,
      eventDateId: null,
      groupId: randomUUID(),
      type: "assigned_item.declined",
      at: verbAt,
    });
  }
  const revoked = byStatus("revoked");
  if (revoked) {
    await activity.assignedItem(ctx, {
      eventId,
      attendeeId: attendee.id,
      assignedItemId: revoked.id,
      itemId: backstage.id,
      itemName: backstage.name,
      eventDateId: null,
      groupId: randomUUID(),
      type: "assigned_item.revoked",
      at: verbAt,
    });
    await activity.assignedItem(ctx, {
      eventId,
      attendeeId: attendee.id,
      assignedItemId: revoked.id,
      itemId: backstage.id,
      itemName: backstage.name,
      eventDateId: null,
      groupId: randomUUID(),
      type: "assigned_item.restored",
      at: new Date(verbAt.getTime() + 60_000),
    });
  }
};
