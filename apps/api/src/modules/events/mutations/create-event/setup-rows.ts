import type {
  EventDate,
  Guestlist,
  Item,
  Repositories,
} from "@runsheet/database";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import {
  assertPlanLimitAllowed,
  canCreateGuestlist,
} from "@/modules/billing/entitlements";
import { recordGuestlistCreated } from "@/modules/guestlists/activity";
import {
  allocateGuestlistCodePrefix,
  allocateGuestlistSlug,
  assertGuestlistUniqueFields,
} from "@/modules/guestlists/helpers/uniqueness";
import { recordItemCreated } from "@/modules/items/activity";
import { assertItemNameAvailable } from "@/modules/items/helpers/uniqueness";
import { recordEventDateCreated } from "../../dates/activity";
import type {
  CreateEventSetupDates,
  CreateEventSetupGuestlists,
  CreateEventSetupItems,
} from "./types";

export const createInitialEventDates = async ({
  actorUserId,
  dates,
  eventId,
  repos,
  workspaceId,
}: {
  actorUserId: string;
  dates: CreateEventSetupDates;
  eventId: string;
  repos: Repositories;
  workspaceId: string;
}): Promise<EventDate[]> => {
  await repos.eventDates.lockEventSchedule(eventId);
  const createdDates: EventDate[] = [];
  for (const date of dates) {
    const overlap = await repos.eventDates.existsOverlap({
      eventId,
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
      eventId,
      startsAt: date.startsAt,
      endsAt: date.endsAt,
      name: date.name ?? null,
      isShowDay: date.isShowDay,
      createdBy: actorUserId,
      updatedBy: actorUserId,
    });
    createdDates.push(createdDate);
    await recordEventDateCreated(repos, {
      workspaceId,
      actorUserId,
      eventId,
      eventDateId: createdDate.id,
      startsAt: createdDate.startsAt,
      endsAt: createdDate.endsAt,
      name: createdDate.name,
      isShowDay: createdDate.isShowDay,
    });
  }
  return createdDates;
};

export const createInitialGuestlists = async ({
  actorUserId,
  eventId,
  guestlists,
  repos,
  workspaceId,
}: {
  actorUserId: string;
  eventId: string;
  guestlists: CreateEventSetupGuestlists;
  repos: Repositories;
  workspaceId: string;
}): Promise<Guestlist[]> => {
  await repos.guestlists.lockEventGuestlists(eventId);
  const createdGuestlists: Guestlist[] = [];
  for (const guestlist of guestlists) {
    assertPlanLimitAllowed(await canCreateGuestlist(repos, eventId));
    const slug = await allocateGuestlistSlug(repos, {
      eventId,
      name: guestlist.name,
    });
    const codePrefix = await allocateGuestlistCodePrefix(repos, {
      eventId,
      name: guestlist.name,
    });
    await assertGuestlistUniqueFields(repos, {
      eventId,
      name: guestlist.name,
      slug,
      codePrefix,
    });
    const createdGuestlist = await insertGuestlist(repos, {
      workspaceId,
      eventId,
      name: guestlist.name,
      slug,
      codePrefix,
      description: guestlist.description ?? null,
      color: guestlist.color ?? null,
      sortOrder: await repos.guestlists.nextSortOrderForEvent(eventId),
      createdByUserId: actorUserId,
      updatedByUserId: actorUserId,
    });
    createdGuestlists.push(createdGuestlist);
    await recordGuestlistCreated(repos, {
      workspaceId,
      eventId,
      actorUserId,
      guestlistId: createdGuestlist.id,
      guestlistName: createdGuestlist.name,
    });
  }
  return createdGuestlists;
};

export const createInitialItems = async ({
  actorUserId,
  dates,
  eventId,
  guestlists,
  items,
  repos,
  workspaceId,
}: {
  actorUserId: string;
  dates: readonly EventDate[];
  eventId: string;
  guestlists: readonly Guestlist[];
  items: CreateEventSetupItems;
  repos: Repositories;
  workspaceId: string;
}): Promise<void> => {
  await repos.items.lockEventItems(eventId);
  for (const item of items) {
    await assertItemNameAvailable(repos, {
      eventId,
      name: item.name,
    });
    const createdItem = await insertItem(repos, {
      workspaceId,
      eventId,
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
      createdByUserId: actorUserId,
      updatedByUserId: actorUserId,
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
      eventId,
      actorUserId,
      itemId: createdItem.id,
      itemName: createdItem.name,
    });
  }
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
