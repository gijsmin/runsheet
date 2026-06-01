import type { CustomField, Event, Guestlist } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import { assertFound } from "@/core/errors/assertions";
import type { GraphQLContext } from "@/core/graphql/context";
import { hasFeature } from "@/modules/billing/entitlements";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";

export type LoadedGuestlist = {
  guestlist: Guestlist;
  event: Event;
};

export type LoadedCustomField = LoadedGuestlist & {
  customField: CustomField;
};

/** Loads a guestlist and its visible event after verifying ownership alignment. */
export const loadVisibleGuestlist = async (
  ctx: GraphQLContext,
  guestlistId: string,
): Promise<LoadedGuestlist | null> => {
  const guestlist = ctx.loaders
    ? await ctx.loaders.guestlistById.load(guestlistId)
    : await ctx.repos.guestlists.findById(guestlistId);
  if (!guestlist || guestlist.deletedAt !== null) return null;

  const event = await loadVisibleEvent(ctx, guestlist.eventId);
  if (!event || event.workspaceId !== guestlist.workspaceId) return null;
  return { guestlist, event };
};

/** Requires event permission and editable event state for a guestlist. */
export const requireEditableGuestlistAccess = async (
  ctx: GraphQLContext,
  guestlistId: string,
  requiredKey: string,
): Promise<LoadedGuestlist> => {
  const loaded = await requireGuestlistAccess(ctx, guestlistId, requiredKey);
  assertEventEditable(loaded.event);
  return loaded;
};

/** Requires event permission and editable event state for a custom field. */
export const requireEditableCustomFieldAccess = async (
  ctx: GraphQLContext,
  customFieldId: string,
  requiredKey = "guestlist.custom_fields.manage",
): Promise<LoadedCustomField> => {
  const loaded = await requireCustomFieldAccess(
    ctx,
    customFieldId,
    requiredKey,
  );
  assertEventEditable(loaded.event);
  return loaded;
};

/** Enforces the workspace custom-fields entitlement before field mutations. */
export const assertCustomFieldsFeature = async (
  ctx: GraphQLContext,
  workspaceId: string,
): Promise<void> => {
  if (await hasFeature(ctx.repos, workspaceId, "customFields")) return;
  throw new ApiError("FEATURE_NOT_AVAILABLE", "Feature not available", {
    exposeDetails: true,
    details: { feature: "customFields", resource: "custom_fields" },
  });
};

const loadVisibleEvent = async (
  ctx: GraphQLContext,
  eventId: string,
): Promise<Event | null> => {
  const event = ctx.loaders
    ? await ctx.loaders.eventById.load(eventId)
    : await ctx.repos.events.findById(eventId);
  if (!event || event.deletedAt !== null) return null;
  return event;
};

const loadVisibleCustomField = async (
  ctx: GraphQLContext,
  customFieldId: string,
): Promise<LoadedCustomField | null> => {
  const customField = ctx.loaders
    ? await ctx.loaders.customFieldById.load(customFieldId)
    : await ctx.repos.customFields.findById(customFieldId);
  if (!customField || customField.deletedAt !== null) return null;

  const loaded = await loadVisibleGuestlist(ctx, customField.guestlistId);
  if (
    !loaded ||
    loaded.guestlist.eventId !== customField.eventId ||
    loaded.guestlist.workspaceId !== customField.workspaceId
  ) {
    return null;
  }
  return { ...loaded, customField };
};

const requireGuestlistAccess = async (
  ctx: GraphQLContext,
  guestlistId: string,
  requiredKey: string,
): Promise<LoadedGuestlist> => {
  const loaded = await loadVisibleGuestlist(ctx, guestlistId);
  assertFound(loaded, "Guestlist not found");
  await requireEventPermission(ctx, {
    workspaceId: loaded.guestlist.workspaceId,
    eventId: loaded.guestlist.eventId,
    requiredKey,
  });
  return loaded;
};

const requireCustomFieldAccess = async (
  ctx: GraphQLContext,
  customFieldId: string,
  requiredKey: string,
): Promise<LoadedCustomField> => {
  const loaded = await loadVisibleCustomField(ctx, customFieldId);
  assertFound(loaded, "Custom field not found");
  await requireEventPermission(ctx, {
    workspaceId: loaded.customField.workspaceId,
    eventId: loaded.customField.eventId,
    requiredKey,
  });
  return loaded;
};
