import type {
  ItemDateLimitResolvers,
  ItemResolvers,
} from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { loadRequired } from "@/core/graphql/loaders/required";
import { toGraphQLEventDate } from "@/modules/events/dates/mapper";
import { deriveScheduleState } from "@/modules/events/helpers/schedule-state";
import { toEventParent } from "@/modules/events/mapper";
import { toGuestlistParent } from "@/modules/guestlists/mapper";

export type ItemDateLimitParent = {
  itemId: string;
  workspaceId: string;
  eventId: string;
  eventDateId: string;
  limit: number;
};

export const itemFieldResolvers: ItemResolvers = {
  event: async (parent, _args, ctx) => {
    const event = await loadRequired(
      ctx.loaders.eventById.load(parent.eventId),
      "Event could not be resolved",
    );
    if (event.workspaceId !== parent.workspaceId) {
      throw new ApiError("INTERNAL_SERVER_ERROR", "Item ownership mismatch");
    }
    const dates = await ctx.loaders.eventDatesByEventId.load(event.id);
    return toEventParent(
      event,
      deriveScheduleState({ status: event.status, dates }),
    );
  },
  dates: async (parent, _args, ctx) => {
    if (parent.appliesToMode === "NOT_DATE_SPECIFIC") return [];
    const dates = await ctx.loaders.itemDatesByItemId.load(parent.id);
    for (const date of dates) {
      if (
        date.workspaceId !== parent.workspaceId ||
        date.eventId !== parent.eventId
      ) {
        throw new ApiError(
          "INTERNAL_SERVER_ERROR",
          "Item date ownership mismatch",
        );
      }
    }
    return dates.map(toGraphQLEventDate);
  },
  dateLimits: async (parent, _args, ctx) => {
    const rows = await ctx.loaders.itemDateLimitsByItemId.load(parent.id);
    return rows.map(
      (row): ItemDateLimitParent => ({
        itemId: parent.id,
        workspaceId: parent.workspaceId,
        eventId: parent.eventId,
        eventDateId: row.eventDateId,
        limit: row.limit,
      }),
    );
  },
  targetGuestlists: async (parent, _args, ctx) => {
    const guestlists = await ctx.loaders.itemGuestlistsByItemId.load(parent.id);
    for (const guestlist of guestlists) {
      if (
        guestlist.deletedAt !== null ||
        guestlist.workspaceId !== parent.workspaceId ||
        guestlist.eventId !== parent.eventId
      ) {
        throw new ApiError(
          "INTERNAL_SERVER_ERROR",
          "Item guestlist ownership mismatch",
        );
      }
    }
    return guestlists.map(toGuestlistParent);
  },
};

export const itemDateLimitFieldResolvers: ItemDateLimitResolvers = {
  eventDate: async (parent, _args, ctx) => {
    const date = await loadRequired(
      ctx.loaders.eventDateById.load(parent.eventDateId),
      "Item date limit references a missing event date",
    );
    if (
      date.workspaceId !== parent.workspaceId ||
      date.eventId !== parent.eventId
    ) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Item date limit ownership mismatch",
      );
    }
    return toGraphQLEventDate(date);
  },
};
