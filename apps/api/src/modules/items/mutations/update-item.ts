import type { MutationResolvers } from "@generated/resolvers";
import type { Event, Item, Repositories } from "@runsheet/database";
import { updateItemInputSchema } from "@runsheet/validation";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { recordItemUpdated } from "../activity";
import { requireEditableItemAccess } from "../helpers/access";
import { diffIds, type IdDiff, idDiffHasChanges } from "../helpers/id-diff";
import {
  loadValidItemEventDates,
  loadValidItemGuestlists,
  loadValidItemPerDateLimits,
} from "../helpers/references";
import { assertItemNameAvailable } from "../helpers/uniqueness";
import {
  buildItemUpdateActivityMetadata,
  type ItemScalarPatch,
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

  const eventDateIds =
    parsed.appliesToMode === undefined
      ? undefined
      : parsed.appliesToMode === "specific_dates"
        ? (parsed.eventDateIds ?? [])
        : [];
  const guestlistIds = parsed.guestlistIds;

  if (eventDateIds !== undefined) {
    await loadValidItemEventDates(ctx.repos, { event, eventDateIds });
  }
  if (guestlistIds !== undefined) {
    await loadValidItemGuestlists(ctx.repos, { event, guestlistIds });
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

  const scalarPatch = buildChangedScalarPatch(item, parsed);
  const metadata = buildItemUpdateActivityMetadata({
    current: item,
    patch: scalarPatch,
    dateDiff,
    guestlistDiff,
  });
  const hasPerDateChanges =
    perDateAction.kind !== "leave" && perDateAction.kind !== "shrink-only-noop";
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
            updatedByUserId: ctx.user.id,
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
  | { kind: "shrink-only-noop" }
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
    case "shrink-only-noop":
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

const buildChangedScalarPatch = (
  item: Item,
  parsed: {
    name?: string | undefined;
    description?: string | null | undefined;
    category?: Item["category"] | undefined;
    appliesToMode?: Item["appliesToMode"] | undefined;
    assignmentScope?: Item["assignmentScope"] | undefined;
    quantityLimitMode?: Item["quantityLimitMode"] | undefined;
    quantityLimit?: number | null | undefined;
    color?: string | null | undefined;
    icon?: string | null | undefined;
  },
): ItemScalarPatch => {
  const patch: ItemScalarPatch = {};
  assignIfChanged(patch, item, "name", parsed.name);
  assignIfChanged(patch, item, "description", parsed.description);
  assignIfChanged(patch, item, "category", parsed.category);
  assignIfChanged(patch, item, "appliesToMode", parsed.appliesToMode);
  assignIfChanged(patch, item, "assignmentScope", parsed.assignmentScope);
  assignIfChanged(patch, item, "quantityLimitMode", parsed.quantityLimitMode);
  assignIfChanged(patch, item, "quantityLimit", parsed.quantityLimit);
  assignIfChanged(patch, item, "color", parsed.color);
  assignIfChanged(patch, item, "icon", parsed.icon);
  return patch;
};

const assignIfChanged = <K extends keyof ItemScalarPatch>(
  patch: ItemScalarPatch,
  item: Pick<Item, K>,
  key: K,
  value: ItemScalarPatch[K] | undefined,
): void => {
  if (value === undefined || Object.is(item[key], value)) return;
  patch[key] = value;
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
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Item already exists", { cause: err });
    }
    throw mapPostgresError(err) ?? err;
  }
};
