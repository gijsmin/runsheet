import type { GuestlistResolvers } from "@generated/resolvers";
import { loadEventParent } from "@/modules/events/helpers/event-parent";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { toCustomFieldParent } from "./custom-fields/mapper";
import { toCustomFieldRepoFilter } from "./helpers/filters";

export const guestlistFieldResolvers: GuestlistResolvers = {
  event: (parent, _args, ctx) => loadEventParent(ctx, parent.eventId),
  customFields: async (parent, args, ctx) => {
    await requireEventPermission(ctx, {
      workspaceId: parent.workspaceId,
      eventId: parent.eventId,
      requiredKey: "guestlist.custom_fields.view",
    });

    const filter = toCustomFieldRepoFilter(args.filter);
    const useDefaultLoader =
      filter.status === "active" && filter.includeDeleted === false;
    const rows = useDefaultLoader
      ? await ctx.loaders.customFieldsByGuestlistId.load(parent.id)
      : await ctx.repos.customFields.listForGuestlist({
          guestlistId: parent.id,
          filter,
        });
    return rows.map(toCustomFieldParent);
  },
  attendeeCount: async (parent, _args, ctx) => {
    await requireEventPermission(ctx, {
      workspaceId: parent.workspaceId,
      eventId: parent.eventId,
      requiredKey: "attendee.view",
    });
    return ctx.loaders.attendeeCountByGuestlistId.load(parent.id);
  },
};
