import type { MutationResolvers } from "@generated/resolvers";
import type {
  Event,
  EventDate,
  Guestlist,
  Item,
  Repositories,
} from "@runsheet/database";
import {
  createEventInputSchema,
  isReservedEventSlug,
} from "@runsheet/validation";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError, throwApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import {
  assertPlanLimitAllowed,
  canCreateActiveEvent,
  canCreateGuestlist,
  recomputeOverLimit,
} from "@/modules/billing/entitlements";
import { recordGuestlistCreated } from "@/modules/guestlists/activity";
import {
  allocateGuestlistCodePrefix,
  allocateGuestlistSlug,
  assertGuestlistUniqueFields,
} from "@/modules/guestlists/helpers/uniqueness";
import { recordItemCreated } from "@/modules/items/activity";
import { assertItemNameAvailable } from "@/modules/items/helpers/uniqueness";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { recordEventActivated, recordEventCreated } from "../activity";
import { recordEventDateCreated } from "../dates/activity";
import { eventSlugCandidates } from "../event/slug";
import { deriveScheduleState } from "../helpers/schedule-state";
import { assertSupportedTimezone } from "../helpers/timezone";
import { toEventParent } from "../mapper";

const MAX_SLUG_ATTEMPTS = 5;

type EventCreateFields = {
  workspaceId: string;
  name: string;
  description: string | null;
  location: string | null;
  timezone: string;
  status: "draft";
  createdBy: string;
  updatedBy: string;
};

/** Creates an active event plus initial setup rows in one transaction. Does not grant the creator an event membership. */
export const createEventResolver: NonNullable<
  MutationResolvers["createEvent"]
> = async (_parent, { workspaceId, input }, ctx) => {
  const access = await requireWorkspacePermission(
    ctx,
    workspaceId,
    "event.create",
  );
  const parsed = parseInput(createEventInputSchema, input);
  assertSupportedTimezone(parsed.timezone);

  if (parsed.slug !== undefined && isReservedEventSlug(parsed.slug)) {
    throwApiError("SLUG_RESERVED", "Event slug is reserved", {
      path: ["slug"],
    });
  }

  const created = await ctx.db.transaction(async ({ repos }) => {
    await repos.workspaceMemberships.lockWorkspaceMemberships(workspaceId);
    assertPlanLimitAllowed(await canCreateActiveEvent(repos, workspaceId));

    const createFields: EventCreateFields = {
      workspaceId,
      name: parsed.name,
      description: parsed.description ?? null,
      location: parsed.location ?? null,
      timezone: parsed.timezone,
      status: "draft",
      createdBy: access.membership.userId,
      updatedBy: access.membership.userId,
    };

    const row = parsed.slug
      ? await insertWithSuppliedSlug(repos, createFields, parsed.slug)
      : await insertWithDerivedSlug(repos, createFields);

    await recordEventCreated(repos, {
      workspaceId,
      actorUserId: access.membership.userId,
      eventId: row.id,
      eventName: row.name,
    });

    await repos.eventDates.lockEventSchedule(row.id);
    const dates: EventDate[] = [];
    for (const date of parsed.dates) {
      const overlap = await repos.eventDates.existsOverlap({
        eventId: row.id,
        startsAt: date.startsAt,
        endsAt: date.endsAt,
      });
      if (overlap) {
        throw new ApiError("INVALID_INPUT", "Event date overlaps", {
          path: ["dates"],
        });
      }
      const createdDate = await repos.eventDates.create({
        workspaceId,
        eventId: row.id,
        startsAt: date.startsAt,
        endsAt: date.endsAt,
        name: date.name ?? null,
        isShowDay: date.isShowDay,
        createdBy: access.membership.userId,
        updatedBy: access.membership.userId,
      });
      dates.push(createdDate);
      await recordEventDateCreated(repos, {
        workspaceId,
        actorUserId: access.membership.userId,
        eventId: row.id,
        eventDateId: createdDate.id,
        startsAt: createdDate.startsAt,
        endsAt: createdDate.endsAt,
        name: createdDate.name,
        isShowDay: createdDate.isShowDay,
      });
    }

    await repos.guestlists.lockEventGuestlists(row.id);
    const guestlists: Guestlist[] = [];
    for (const guestlist of parsed.guestlists) {
      assertPlanLimitAllowed(await canCreateGuestlist(repos, row.id));
      const slug = await allocateGuestlistSlug(repos, {
        eventId: row.id,
        name: guestlist.name,
      });
      const codePrefix = await allocateGuestlistCodePrefix(repos, {
        eventId: row.id,
        name: guestlist.name,
      });
      await assertGuestlistUniqueFields(repos, {
        eventId: row.id,
        name: guestlist.name,
        slug,
        codePrefix,
      });
      const createdGuestlist = await insertGuestlist(repos, {
        workspaceId,
        eventId: row.id,
        name: guestlist.name,
        slug,
        codePrefix,
        description: guestlist.description ?? null,
        color: guestlist.color ?? null,
        sortOrder: await repos.guestlists.nextSortOrderForEvent(row.id),
        createdByUserId: access.membership.userId,
        updatedByUserId: access.membership.userId,
      });
      guestlists.push(createdGuestlist);
      await recordGuestlistCreated(repos, {
        workspaceId,
        eventId: row.id,
        actorUserId: access.membership.userId,
        guestlistId: createdGuestlist.id,
        guestlistName: createdGuestlist.name,
      });
    }

    await repos.items.lockEventItems(row.id);
    for (const item of parsed.items ?? []) {
      await assertItemNameAvailable(repos, {
        eventId: row.id,
        name: item.name,
      });
      const createdItem = await insertItem(repos, {
        workspaceId,
        eventId: row.id,
        name: item.name,
        description: item.description ?? null,
        category: item.category,
        appliesToMode: item.appliesToMode,
        assignmentScope: item.assignmentScope ?? "attendees",
        quantityLimitMode:
          item.quantityLimitMode ??
          (item.quantityLimit === null || item.quantityLimit === undefined
            ? "unlimited"
            : "total"),
        quantityLimit: item.quantityLimit ?? null,
        color: item.color ?? null,
        icon: item.icon ?? null,
        createdByUserId: access.membership.userId,
        updatedByUserId: access.membership.userId,
      });
      await repos.itemDates.replaceForItem({
        workspaceId,
        itemId: createdItem.id,
        eventDateIds:
          item.appliesToMode === "specific_dates"
            ? resolveIndexedIds(dates, item.eventDateIndices ?? [], "date")
            : [],
      });
      await repos.itemGuestlists.replaceForItem({
        workspaceId,
        itemId: createdItem.id,
        guestlistIds:
          item.guestlistIndices && item.guestlistIndices.length > 0
            ? resolveIndexedIds(guestlists, item.guestlistIndices, "guestlist")
            : [],
      });
      await recordItemCreated(repos, {
        workspaceId,
        eventId: row.id,
        actorUserId: access.membership.userId,
        itemId: createdItem.id,
        itemName: createdItem.name,
      });
    }

    const activated = await repos.events.setStatus({
      id: row.id,
      status: "active",
      archivedAt: null,
      updatedBy: access.membership.userId,
    });
    await recordEventActivated(repos, {
      workspaceId,
      actorUserId: access.membership.userId,
      eventId: activated.id,
      eventName: activated.name,
    });
    await recomputeOverLimit(repos, workspaceId);
    return { event: activated, dates };
  });

  return toEventParent(
    created.event,
    deriveScheduleState({ status: created.event.status, dates: created.dates }),
  );
};

/** Inserts with a user-supplied slug; a unique violation maps to SLUG_TAKEN (no retry). */
const insertWithSuppliedSlug = async (
  repos: Repositories,
  fields: EventCreateFields,
  slug: string,
): Promise<Event> => {
  try {
    return await repos.events.create({ ...fields, slug });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throwApiError("SLUG_TAKEN", "Event slug is already in use", {
        path: ["slug"],
      });
    }
    throw mapPostgresError(err) ?? err;
  }
};

/** Inserts with a slug derived from `name`, trying `-N` candidates; throws CONFLICT after MAX_SLUG_ATTEMPTS. */
const insertWithDerivedSlug = async (
  repos: Repositories,
  fields: EventCreateFields,
): Promise<Event> => {
  for (const candidate of eventSlugCandidates(fields.name, MAX_SLUG_ATTEMPTS)) {
    const created = await repos.events.createIfSlugAvailable({
      ...fields,
      slug: candidate,
    });
    if (created) return created;
  }
  throw new ApiError("CONFLICT", "Could not allocate event slug");
};

const insertGuestlist = async (
  repos: Repositories,
  input: Parameters<Repositories["guestlists"]["create"]>[0],
): Promise<Guestlist> => {
  try {
    return await repos.guestlists.create(input);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Guestlist already exists", {
        cause: err,
      });
    }
    throw mapPostgresError(err) ?? err;
  }
};

const insertItem = async (
  repos: Repositories,
  input: Parameters<Repositories["items"]["create"]>[0],
): Promise<Item> => {
  try {
    return await repos.items.create(input);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Item already exists", { cause: err });
    }
    throw mapPostgresError(err) ?? err;
  }
};

const resolveIndexedIds = <T extends { id: string }>(
  rows: readonly T[],
  indices: readonly number[],
  kind: "date" | "guestlist",
): string[] =>
  indices.map((index) => {
    const row = rows[index];
    if (!row) {
      throw new ApiError(
        "INVALID_INPUT",
        `${kind === "date" ? "Event date" : "Guestlist"} index is out of range`,
      );
    }
    return row.id;
  });
