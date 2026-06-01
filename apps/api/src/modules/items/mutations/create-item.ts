import type { MutationResolvers } from "@generated/resolvers";
import type { Item, Repositories } from "@runsheet/database";
import { createItemInputSchema } from "@runsheet/validation";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertEventEditable,
  assertEventExists,
} from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordItemCreated } from "../activity";
import {
  loadValidItemEventDates,
  loadValidItemGuestlists,
  loadValidItemPerDateLimits,
} from "../helpers/references";
import { assertItemNameAvailable } from "../helpers/uniqueness";
import { toItemParent } from "../mapper";

export const createItemResolver: NonNullable<
  MutationResolvers["createItem"]
> = async (_parent, { eventId, input }, ctx) => {
  requireAuth(ctx);
  const event = await ctx.repos.events.findById(eventId);
  assertEventExists(event);
  const access = await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "item.create",
  });
  assertEventEditable(event);

  const parsed = parseInput(createItemInputSchema, input);
  const eventDateIds =
    parsed.appliesToMode === "specific_dates"
      ? (parsed.eventDateIds ?? [])
      : [];
  const guestlistIds = parsed.guestlistIds ?? [];
  await loadValidItemEventDates(ctx.repos, { event, eventDateIds });
  await loadValidItemGuestlists(ctx.repos, { event, guestlistIds });

  const perDateLimits = parsed.perDateLimits ?? [];
  const sanitizedPerDateLimits =
    perDateLimits.length === 0
      ? []
      : await loadValidItemPerDateLimits(ctx.repos, {
          event,
          perDateLimits,
          effectiveSelectedDateIds:
            eventDateIds.length === 0 ? null : eventDateIds,
        });

  const created = await ctx.db.transaction(async ({ repos }) => {
    await repos.items.lockEventItems(eventId);
    await assertItemNameAvailable(repos, { eventId, name: parsed.name });
    const row = await insertItem(repos, {
      workspaceId: event.workspaceId,
      eventId,
      name: parsed.name,
      description: parsed.description ?? null,
      category: parsed.category,
      appliesToMode: parsed.appliesToMode,
      assignmentScope: parsed.assignmentScope ?? "attendees",
      quantityLimitMode:
        parsed.quantityLimitMode ??
        (parsed.quantityLimit === null || parsed.quantityLimit === undefined
          ? "unlimited"
          : "total"),
      quantityLimit: parsed.quantityLimit ?? null,
      color: parsed.color ?? null,
      icon: parsed.icon ?? null,
      createdByUserId: access.membership.userId,
      updatedByUserId: access.membership.userId,
    });
    await repos.itemDates.replaceForItem({
      workspaceId: event.workspaceId,
      itemId: row.id,
      eventDateIds,
    });
    await repos.itemGuestlists.replaceForItem({
      workspaceId: event.workspaceId,
      itemId: row.id,
      guestlistIds,
    });
    if (sanitizedPerDateLimits.length > 0) {
      await repos.itemDateLimits.replaceForItem({
        workspaceId: event.workspaceId,
        itemId: row.id,
        limits: sanitizedPerDateLimits,
      });
    }
    await recordItemCreated(repos, {
      workspaceId: event.workspaceId,
      eventId,
      actorUserId: access.membership.userId,
      itemId: row.id,
      itemName: row.name,
    });
    return row;
  });

  return toItemParent(created);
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
