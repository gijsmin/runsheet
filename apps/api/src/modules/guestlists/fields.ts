import type { GuestlistResolvers } from "@generated/resolvers";
import { loadRequired } from "@/core/graphql/loaders/required";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { deriveScheduleState } from "@/modules/events/helpers/schedule-state";
import { toEventParent } from "@/modules/events/mapper";
import { toCustomFieldParent } from "./custom-fields/mapper";
import { toCustomFieldRepoFilter } from "./helpers/filters";

export const guestlistFieldResolvers: GuestlistResolvers = {
  event: async (parent, _args, ctx) => {
    const event = await loadRequired(
      ctx.loaders.eventById.load(parent.eventId),
      "Event could not be resolved",
    );
    const dates = await ctx.loaders.eventDatesByEventId.load(event.id);
    return toEventParent(
      event,
      deriveScheduleState({ status: event.status, dates }),
    );
  },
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
