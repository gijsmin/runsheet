import type { MutationResolvers } from "@generated/resolvers";
import type { Event, Item, Repositories } from "@runsheet/database";
import {
  type UpdateItemInput,
  updateItemInputSchema,
} from "@runsheet/validation";
import { mapUniqueViolation } from "@/core/db/errors";
import { parseInput } from "@/core/errors/validation";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertAssignedEventDateAllowedByScope,
  assertGuestlistTargetsAllow,
  assertItemAssignmentScopeAllowsAttendees,
} from "@/modules/attendees/helpers/assign-eligibility";
import { recordItemUpdated } from "../activity";
import { requireEditableItemAccess } from "../helpers/access";
import { diffIds, type IdDiff, idDiffHasChanges } from "../helpers/id-diff";
import {
  buildChangedItemScalarPatch,
  eventDateIdsForUpdate,
  guestlistIdsForUpdate,
} from "../helpers/item-mutation-normalization";
import {
  assertValidItemEventDates,
  assertValidItemGuestlists,
  loadValidItemPerDateLimits,
} from "../helpers/references";
import { assertItemNameAvailable } from "../helpers/uniqueness";
import {
  buildItemUpdateActivityMetadata,
  itemUpdateMetadataHasChanges,
} from "../helpers/update-metadata";
import { toItemParent } from "../mapper";

type ItemUpdatePatch = Parameters<Repositories["items"]["update"]>[1];

export const updateItemResolver: NonNullable<
  MutationResolvers["updateItem"]
> = async (_parent, { itemId, input }, ctx) => {
  requireAuth(ctx);
  const { item, event } = await requireEditableItemAccess(
    ctx,
    itemId,
    "item.update",
  );
  const parsed = parseInput(updateItemInputSchema, input);

  const eventDateIds = eventDateIdsForUpdate(parsed);
  const guestlistIds = guestlistIdsForUpdate(parsed);

  if (eventDateIds !== undefined) {
    await assertValidItemEventDates(ctx.repos, { event, eventDateIds });
  }
  if (guestlistIds !== undefined) {
    await assertValidItemGuestlists(ctx.repos, { event, guestlistIds });
  }
  if (parsed.name !== undefined && parsed.name !== item.name) {
    await assertItemNameAvailable(ctx.repos, {
      eventId: event.id,
      name: parsed.name,
      excludeItemId: item.id,
    });
  }

  const { dateDiff, guestlistDiff } = await loadLinkDiffs(ctx.repos, {
    itemId,
    eventDateIds,
    guestlistIds,
  });

  /**
   * `perDateLimits === undefined`:
   *   - mode stays `per_date` → leave existing rows alone
   *   - mode changes away from `per_date` → delete all existing rows
   * `perDateLimits` supplied → validate, then replace all rows
   */
  const nextQuantityMode = parsed.quantityLimitMode ?? item.quantityLimitMode;
  const perDateAction = await resolvePerDateLimitsAction({
    ctx,
    event,
    item,
    parsedPerDateLimits: parsed.perDateLimits,
    nextQuantityMode,
    nextEventDateIds: eventDateIds,
  });
  await assertItemUpdateKeepsAssignedRowsAvailable(ctx.repos, {
    item,
    parsed,
    eventDateIds,
    guestlistIds,
  });

  const scalarPatch = buildChangedItemScalarPatch(item, parsed);
  const metadata = buildItemUpdateActivityMetadata({
    current: item,
    patch: scalarPatch,
    dateDiff,
    guestlistDiff,
  });
  const hasPerDateChanges = perDateAction.kind !== "leave";
  if (!itemUpdateMetadataHasChanges(metadata) && !hasPerDateChanges) {
    return toItemParent(item);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const hasScalarChanges = Object.keys(scalarPatch).length > 0;
    const row =
      hasScalarChanges ||
      (dateDiff !== null && idDiffHasChanges(dateDiff)) ||
      (guestlistDiff !== null && idDiffHasChanges(guestlistDiff))
        ? await updateItem(repos, itemId, {
            ...scalarPatch,
            updatedBy: ctx.user.id,
          })
        : item;
    if (eventDateIds !== undefined) {
      await repos.itemDates.replaceForItem({
        workspaceId: event.workspaceId,
        itemId,
        eventDateIds,
      });
    }
    if (guestlistIds !== undefined) {
      await repos.itemGuestlists.replaceForItem({
        workspaceId: event.workspaceId,
        itemId,
        guestlistIds,
      });
    }
    await applyPerDateLimitsAction(repos, {
      workspaceId: event.workspaceId,
      itemId,
      action: perDateAction,
    });
    await recordItemUpdated(repos, {
      workspaceId: event.workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      itemId,
      itemName: row.name,
      metadata,
    });
    return row;
  });

  return toItemParent(updated);
};

type PerDateLimitsAction =
  | { kind: "leave" }
  | { kind: "shrink"; keepEventDateIds: readonly string[] }
  | { kind: "delete-all" }
  | {
      kind: "replace";
      limits: ReadonlyArray<{ eventDateId: string; limit: number }>;
    };

const resolvePerDateLimitsAction = async (args: {
  ctx: GraphQLContext;
  event: Event;
  item: Item;
  parsedPerDateLimits:
    | ReadonlyArray<{ eventDateId: string; limit: number }>
    | undefined;
  nextQuantityMode: Item["quantityLimitMode"];
  nextEventDateIds: readonly string[] | undefined;
}): Promise<PerDateLimitsAction> => {
  if (args.parsedPerDateLimits !== undefined) {
    const effectiveSelectedDateIds =
      args.nextEventDateIds === undefined
        ? // Existing date scope determines the gate
          await currentSelectedEventDateIds(args.ctx, args.item.id)
        : args.nextEventDateIds.length === 0
          ? null
          : args.nextEventDateIds;
    const sanitized = await loadValidItemPerDateLimits(args.ctx.repos, {
      event: args.event,
      perDateLimits: args.parsedPerDateLimits,
      effectiveSelectedDateIds,
    });
    return { kind: "replace", limits: sanitized };
  }

  if (args.nextQuantityMode !== "per_date") {
    if (args.item.quantityLimitMode === "per_date") {
      return { kind: "delete-all" };
    }
    return { kind: "leave" };
  }

  // Mode stays per_date and perDateLimits omitted — leave rows alone,
  // but still honor the "shrink dates → drop stale rows" rule.
  if (
    args.nextEventDateIds === undefined ||
    args.nextEventDateIds.length === 0
  ) {
    return { kind: "leave" };
  }
  return {
    kind: "shrink",
    keepEventDateIds: args.nextEventDateIds,
  };
};

const currentSelectedEventDateIds = async (
  ctx: GraphQLContext,
  itemId: string,
): Promise<readonly string[] | null> => {
  const rows = await ctx.repos.itemDates.listByItemIds({ itemIds: [itemId] });
  if (rows.length === 0) return null;
  return rows.map((row) => row.eventDateId);
};

const assertItemUpdateKeepsAssignedRowsAvailable = async (
  repos: Repositories,
  args: {
    item: Item;
    parsed: Pick<UpdateItemInput, "appliesToMode" | "assignmentScope">;
    eventDateIds: readonly string[] | undefined;
    guestlistIds: readonly string[] | undefined;
  },
): Promise<void> => {
  const availabilityTouched =
    args.parsed.appliesToMode !== undefined ||
    args.parsed.assignmentScope !== undefined ||
    args.eventDateIds !== undefined ||
    args.guestlistIds !== undefined;
  if (!availabilityTouched) return;

  const assignedRows = await repos.assignedItems.listByItemIds({
    itemIds: [args.item.id],
  });
  if (assignedRows.length === 0) return;

  const nextAssignmentScope =
    args.parsed.assignmentScope ?? args.item.assignmentScope;
  assertItemAssignmentScopeAllowsAttendees(nextAssignmentScope, [
    "assignmentScope",
  ]);

  const nextAppliesToMode =
    args.parsed.appliesToMode ?? args.item.appliesToMode;
  const nextEventDateIds = await resolveNextEventDateIds(repos, {
    item: args.item,
    appliesToMode: nextAppliesToMode,
    eventDateIds: args.eventDateIds,
  });
  for (const row of assignedRows) {
    assertAssignedEventDateAllowedByScope({
      appliesToMode: nextAppliesToMode,
      eventDateId: row.eventDateId,
      allowedEventDateIds: nextEventDateIds,
      path: ["eventDateIds"],
    });
  }

  const nextGuestlistIds = await resolveNextGuestlistIds(repos, {
    itemId: args.item.id,
    guestlistIds: args.guestlistIds,
  });
  if (nextGuestlistIds.length === 0) return;

  const attendeeIds = [
    ...new Set(
      assignedRows.flatMap((row) => (row.attendeeId ? [row.attendeeId] : [])),
    ),
  ];
  const attendees = await repos.attendees.findByIds({ ids: attendeeIds });
  const attendeesById = new Map(
    attendees.map((attendee) => [attendee.id, attendee]),
  );
  for (const row of assignedRows) {
    // Order-scoped rows (spec 0032) carry no attendee and no guestlist tie.
    const attendee = row.attendeeId
      ? attendeesById.get(row.attendeeId)
      : undefined;
    if (!attendee) continue;
    assertGuestlistTargetsAllow(nextGuestlistIds, attendee.guestlistId, [
      "guestlistIds",
    ]);
  }
};

const resolveNextEventDateIds = async (
  repos: Repositories,
  args: {
    item: Item;
    appliesToMode: Item["appliesToMode"];
    eventDateIds: readonly string[] | undefined;
  },
): Promise<readonly string[]> => {
  if (args.appliesToMode !== "specific_dates") return [];
  if (args.eventDateIds !== undefined) return args.eventDateIds;
  const rows = await repos.itemDates.listByItemIds({ itemIds: [args.item.id] });
  return rows.map((row) => row.eventDateId);
};

const resolveNextGuestlistIds = async (
  repos: Repositories,
  args: {
    itemId: string;
    guestlistIds: readonly string[] | undefined;
  },
): Promise<readonly string[]> => {
  if (args.guestlistIds !== undefined) return args.guestlistIds;
  const rows = await repos.itemGuestlists.listByItemIds({
    itemIds: [args.itemId],
  });
  return rows.map((row) => row.guestlistId);
};

const applyPerDateLimitsAction = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    itemId: string;
    action: PerDateLimitsAction;
  },
): Promise<void> => {
  switch (args.action.kind) {
    case "leave":
      return;
    case "delete-all":
      await repos.itemDateLimits.removeByItem(args.itemId);
      return;
    case "shrink":
      await repos.itemDateLimits.removeByItemForEventDatesNotIn({
        itemId: args.itemId,
        keepEventDateIds: args.action.keepEventDateIds,
      });
      return;
    case "replace":
      await repos.itemDateLimits.replaceForItem({
        workspaceId: args.workspaceId,
        itemId: args.itemId,
        limits: args.action.limits,
      });
      return;
  }
};

const loadLinkDiffs = async (
  repos: Repositories,
  args: {
    itemId: string;
    eventDateIds?: readonly string[] | undefined;
    guestlistIds?: readonly string[] | undefined;
  },
): Promise<{ dateDiff: IdDiff | null; guestlistDiff: IdDiff | null }> => {
  const [dateLinks, guestlistLinks] = await Promise.all([
    args.eventDateIds === undefined
      ? Promise.resolve(null)
      : repos.itemDates.listByItemIds({ itemIds: [args.itemId] }),
    args.guestlistIds === undefined
      ? Promise.resolve(null)
      : repos.itemGuestlists.listByItemIds({ itemIds: [args.itemId] }),
  ]);
  return {
    dateDiff:
      args.eventDateIds === undefined || dateLinks === null
        ? null
        : diffIds(
            dateLinks.map((link) => link.eventDateId),
            args.eventDateIds,
          ),
    guestlistDiff:
      args.guestlistIds === undefined || guestlistLinks === null
        ? null
        : diffIds(
            guestlistLinks.map((link) => link.guestlistId),
            args.guestlistIds,
          ),
  };
};

const updateItem = async (
  repos: Repositories,
  id: string,
  patch: ItemUpdatePatch,
): Promise<Item> => {
  try {
    return await repos.items.update(id, patch);
  } catch (err) {
    throw (
      mapUniqueViolation(err, {
        code: "CONFLICT",
        message: "Item already exists",
      }) ?? err
    );
  }
};
