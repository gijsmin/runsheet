import type { EventResolvers } from "@generated/resolvers";
import { loadRequired } from "@/core/graphql/loaders/required";
import { eventAttendeesResolver } from "@/modules/attendees/queries/attendees";
import { eventCheckInRosterResolver } from "@/modules/attendees/queries/check-in-roster";
import { isUploadedVisibleFile } from "@/modules/files/helpers/visibility";
import { toFileParent } from "@/modules/files/mapper";
import { toItemRepoFilter } from "@/modules/items/helpers/filters";
import { toItemParent } from "@/modules/items/mapper";
import { toTemplateRepoFilter } from "@/modules/templates/helpers/filters";
import { toTemplateParent } from "@/modules/templates/mapper";
import { toGraphQLWorkspace } from "@/modules/workspaces/workspace/mapper";
import { toGraphQLEventDate } from "./dates/mapper";
import { eventViewerPermissionsResolver } from "./event/viewer-permissions";
import {
  requireEventPermission,
  resolveEventPermissions,
} from "./helpers/permissions";

/**
 * Field resolvers for `Event`. The parent is `EventParent` (declared via
 * codegen `mappers` config). The `workspace` relation is hydrated through the
 * `workspaceById` DataLoader and `permissions` through the
 * `eventPermissions` DataLoader.
 */
export const eventFieldResolvers: EventResolvers = {
  workspace: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.workspaceById.load(parent.workspaceId),
      "Workspace could not be resolved",
    ).then(toGraphQLWorkspace),
  image: async (parent, _args, ctx) => {
    if (!parent.imageFileId) return null;
    const file = await ctx.loaders.fileById.load(parent.imageFileId);
    return isUploadedVisibleFile(file) ? toFileParent(file) : null;
  },
  dates: (parent, _args, ctx) =>
    ctx.loaders.eventDatesByEventId
      .load(parent.id)
      .then((dates) => dates.map(toGraphQLEventDate)),
  items: async (parent, args, ctx) => {
    await requireEventPermission(ctx, {
      workspaceId: parent.workspaceId,
      eventId: parent.id,
      requiredKey: "item.view",
    });

    const filter = toItemRepoFilter(args.filter);
    const useDefaultLoader =
      filter.status === "active" && filter.includeDeleted === false;
    const rows = useDefaultLoader
      ? await ctx.loaders.itemsByEventId.load(parent.id)
      : await ctx.repos.items.listForEvent({
          eventId: parent.id,
          filter,
        });
    return rows.map(toItemParent);
  },
  templates: async (parent, args, ctx) => {
    await requireEventPermission(ctx, {
      workspaceId: parent.workspaceId,
      eventId: parent.id,
      requiredKey: "event.view",
    });

    const filter = toTemplateRepoFilter(args.filter);
    const useDefaultLoader =
      filter.status === "active" && filter.includeDeleted === false;
    const rows = useDefaultLoader
      ? await ctx.loaders.templatesByEventId.load(parent.id)
      : await ctx.repos.templates.listForEvent({
          eventId: parent.id,
          filter,
        });
    return rows.map(toTemplateParent);
  },
  attendees: eventAttendeesResolver,
  // Nullable + not-found-safe: the events list must not 403 a whole page when
  // the viewer lacks attendee.view on one event, so degrade to null there.
  attendeeCount: async (parent, _args, ctx) => {
    const permissions = await resolveEventPermissions(ctx, {
      workspaceId: parent.workspaceId,
      eventId: parent.id,
    });
    if (!permissions.has("attendee.view")) return null;
    return ctx.loaders.attendeeCountByEventId.load(parent.id);
  },
  checkInRoster: eventCheckInRosterResolver,
  permissions: eventViewerPermissionsResolver,
};
