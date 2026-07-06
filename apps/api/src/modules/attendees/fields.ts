import type {
  AssignedItemResolvers,
  AttendeeConnectionResolvers,
  AttendeeCustomFieldValueResolvers,
  AttendeeRemarkResolvers,
  AttendeeResolvers,
  CheckInResolvers,
  CheckInRosterConnectionResolvers,
  RelatedAttendeeResolvers,
} from "@generated/resolvers";
import { formatAttendeeDisplayId } from "@runsheet/validation";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { loadRequired } from "@/core/graphql/loaders/required";
import { toAuthUser } from "@/modules/auth/mapper";
import { buildAttendeeActionUrl } from "@/modules/briefing/attendee-action-url";
import { toGraphQLEventDate } from "@/modules/events/dates/mapper";
import {
  requireEventPermission,
  resolveEventPermissions,
} from "@/modules/events/helpers/permissions";
import { deriveScheduleState } from "@/modules/events/helpers/schedule-state";
import { toEventParent } from "@/modules/events/mapper";
import { toCustomFieldParent } from "@/modules/guestlists/custom-fields/mapper";
import { toGuestlistParent } from "@/modules/guestlists/mapper";
import { toItemParent } from "@/modules/items/mapper";
import { toUser } from "@/modules/users/mapper";
import { toGqlAttendeeStatus } from "./helpers/graphql-enums";
import { deriveLifecycleStage } from "./helpers/lifecycle-stage";
import {
  toAssignedItemParent,
  toAttendeeCustomFieldValueParent,
  toAttendeeParent,
  toAttendeeRemarkParent,
  toCheckInParent,
  toRelatedAttendeeParent,
} from "./mapper";

/** Loads + ownership-checks the attendee's current guestlist via the shared loader. */
const loadOwnedGuestlist = async (
  ctx: GraphQLContext,
  parent: { guestlistId: string; workspaceId: string; eventId: string },
) => {
  const guestlist = await loadRequired(
    ctx.loaders.guestlistById.load(parent.guestlistId),
    "Attendee guestlist could not be resolved",
  );
  if (
    guestlist.workspaceId !== parent.workspaceId ||
    guestlist.eventId !== parent.eventId
  ) {
    throw new ApiError("INTERNAL_SERVER_ERROR", "Attendee guestlist mismatch");
  }
  return guestlist;
};

const requireAssignedItemReadPermission = async (
  ctx: GraphQLContext,
  parent: { workspaceId: string; eventId: string },
) => {
  const permissions = await resolveEventPermissions(ctx, {
    workspaceId: parent.workspaceId,
    eventId: parent.eventId,
  });
  if (!permissions.has("item.view") && !permissions.has("item.assign")) {
    throw new ApiError("FORBIDDEN", "Missing permission", {
      details: { permission: "item.view" },
    });
  }
};

export const attendeeFieldResolvers: AttendeeResolvers = {
  event: async (parent, _args, ctx) => {
    const event = await loadRequired(
      ctx.loaders.eventById.load(parent.eventId),
      "Attendee event could not be resolved",
    );
    if (event.workspaceId !== parent.workspaceId) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Attendee ownership mismatch",
      );
    }
    const dates = await ctx.loaders.eventDatesByEventId.load(event.id);
    return toEventParent(
      event,
      deriveScheduleState({ status: event.status, dates }),
    );
  },
  guestlist: async (parent, _args, ctx) =>
    toGuestlistParent(await loadOwnedGuestlist(ctx, parent)),
  eventDates: async (parent, _args, ctx) => {
    const dates = await ctx.loaders.eventDatesByAttendeeId.load(parent.id);
    for (const date of dates) {
      if (
        date.workspaceId !== parent.workspaceId ||
        date.eventId !== parent.eventId
      ) {
        throw new ApiError(
          "INTERNAL_SERVER_ERROR",
          "Attendee date ownership mismatch",
        );
      }
    }
    return dates.map(toGraphQLEventDate);
  },
  displayId: async (parent, _args, ctx) => {
    const guestlist = await loadOwnedGuestlist(ctx, parent);
    return formatAttendeeDisplayId(guestlist.codePrefix, parent.displayNumber);
  },
  briefingUrl: (parent) =>
    buildAttendeeActionUrl(env.externalOrigins[0] ?? "", parent.accessKey),
  customFieldValues: async (parent, _args, ctx) => {
    const rows = await ctx.loaders.attendeeCustomFieldValuesByAttendeeId.load(
      parent.id,
    );
    for (const row of rows) {
      if (row.workspaceId !== parent.workspaceId) {
        throw new ApiError(
          "INTERNAL_SERVER_ERROR",
          "Attendee value ownership mismatch",
        );
      }
    }
    // Stored values for fields outside the attendee's CURRENT guestlist are
    // preserved in the DB but hidden from reads (spec 0029 §State Transitions);
    // surface only values whose field is active on the current guestlist.
    const activeFields = await ctx.loaders.customFieldsByGuestlistId.load(
      parent.guestlistId,
    );
    const activeFieldIds = new Set(
      activeFields
        .filter((field) => field.workspaceId === parent.workspaceId)
        .map((field) => field.id),
    );
    return rows
      .filter((row) => activeFieldIds.has(row.customFieldId))
      .map(toAttendeeCustomFieldValueParent);
  },
  remarks: async (parent, _args, ctx) => {
    await requireEventPermission(ctx, {
      workspaceId: parent.workspaceId,
      eventId: parent.eventId,
      requiredKey: "attendee.remarks.view",
    });
    const rows = await ctx.loaders.attendeeRemarksByAttendeeId.load(parent.id);
    return rows.map(toAttendeeRemarkParent);
  },
  relatedAttendees: async (parent, _args, ctx) => {
    await requireEventPermission(ctx, {
      workspaceId: parent.workspaceId,
      eventId: parent.eventId,
      requiredKey: "attendee.related.view",
    });
    const rows = await ctx.loaders.relatedAttendeesByAttendeeId.load(parent.id);
    return rows.map(toRelatedAttendeeParent);
  },
  assignedItems: async (parent, _args, ctx) => {
    await requireAssignedItemReadPermission(ctx, parent);
    // The loader already returns only non-deleted assigned-item rows.
    const rows = await ctx.loaders.assignedItemsByAttendeeId.load(parent.id);
    for (const row of rows) {
      if (
        row.workspaceId !== parent.workspaceId ||
        row.eventId !== parent.eventId
      ) {
        throw new ApiError(
          "INTERNAL_SERVER_ERROR",
          "Assigned item ownership mismatch",
        );
      }
    }
    return rows.map(toAssignedItemParent);
  },
  activeCheckIn: async (parent, _args, ctx) => {
    const permissions = await resolveEventPermissions(ctx, {
      workspaceId: parent.workspaceId,
      eventId: parent.eventId,
    });
    if (!permissions.has("checkin.view")) return null;
    // The list loader returns active check-ins most-recent first; the singular
    // field exposes the latest active check-in across dates.
    const rows = await ctx.loaders.activeCheckInsByAttendeeId.load(parent.id);
    const row = rows[0] ?? null;
    if (!row) return null;
    if (
      row.workspaceId !== parent.workspaceId ||
      row.eventId !== parent.eventId
    ) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Check-in ownership mismatch",
      );
    }
    return toCheckInParent(row);
  },
  checkIns: async (parent, _args, ctx) => {
    const permissions = await resolveEventPermissions(ctx, {
      workspaceId: parent.workspaceId,
      eventId: parent.eventId,
    });
    if (!permissions.has("checkin.view")) return [];
    const rows = await ctx.loaders.activeCheckInsByAttendeeId.load(parent.id);
    for (const row of rows) {
      if (
        row.workspaceId !== parent.workspaceId ||
        row.eventId !== parent.eventId
      ) {
        throw new ApiError(
          "INTERNAL_SERVER_ERROR",
          "Check-in ownership mismatch",
        );
      }
    }
    return rows.map(toCheckInParent);
  },
  lifecycleStage: async (parent, _args, ctx) => {
    const permissions = await resolveEventPermissions(ctx, {
      workspaceId: parent.workspaceId,
      eventId: parent.eventId,
    });
    // Check-in state only contributes to the derived stage when the viewer may
    // see it (checkin.view); issued state only when the viewer can read items.
    const hasActiveCheckIn = permissions.has("checkin.view")
      ? (await ctx.loaders.activeCheckInsByAttendeeId.load(parent.id)).length >
        0
      : false;
    let issuableCount = 0;
    let issuedCount = 0;
    if (permissions.has("item.view") || permissions.has("item.assign")) {
      const rows = await ctx.loaders.assignedItemsByAttendeeId.load(parent.id);
      const issuable = rows.filter(
        (row) =>
          row.workspaceId === parent.workspaceId &&
          row.eventId === parent.eventId &&
          row.status === "approved",
      );
      issuableCount = issuable.length;
      issuedCount = issuable.filter((row) => row.issuedAt !== null).length;
    }
    return deriveLifecycleStage({
      status: parent.status,
      hasActiveCheckIn,
      issuableCount,
      issuedCount,
    });
  },
};

export const attendeeConnectionFieldResolvers: AttendeeConnectionResolvers = {
  groupCounts: async (parent, _args, ctx) => {
    await requireEventPermission(ctx, {
      workspaceId: parent.workspaceId,
      eventId: parent.eventId,
      requiredKey: "attendee.view",
    });
    const rows = await ctx.repos.attendees.countByStatus({
      eventId: parent.eventId,
      filter: parent.filter,
    });
    return rows.map((row) => ({
      status: toGqlAttendeeStatus(row.status),
      count: row.count,
    }));
  },
};

export const checkInRosterConnectionFieldResolvers: CheckInRosterConnectionResolvers =
  {
    facets: async (parent, _args, ctx) => {
      await requireEventPermission(ctx, {
        workspaceId: parent.workspaceId,
        eventId: parent.eventId,
        requiredKey: "checkin.view",
      });
      return ctx.repos.checkInRoster.countRosterFacets({
        workspaceId: parent.workspaceId,
        eventId: parent.eventId,
        filter: parent.filter,
      });
    },
  };

export const attendeeCustomFieldValueFieldResolvers: AttendeeCustomFieldValueResolvers =
  {
    customField: async (parent, _args, ctx) => {
      const field = await loadRequired(
        ctx.loaders.customFieldById.load(parent.customFieldId),
        "Custom field could not be resolved",
      );
      if (field.workspaceId !== parent.workspaceId) {
        throw new ApiError(
          "INTERNAL_SERVER_ERROR",
          "Custom field ownership mismatch",
        );
      }
      return toCustomFieldParent(field);
    },
  };

export const attendeeRemarkFieldResolvers: AttendeeRemarkResolvers = {
  createdBy: async (parent, _args, ctx) => {
    if (!parent.createdBy) return null;
    const row = await ctx.loaders.userById.load(parent.createdBy);
    return row ? toUser(toAuthUser(row)) : null;
  },
  // Author's free-text workspace-member title, resolved at read time. The remark
  // is already gated by `attendee.remarks.view`, so this inherits that guard.
  createdByTitle: async (parent, _args, ctx) => {
    if (!parent.createdBy) return null;
    const membership =
      await ctx.loaders.workspaceMembershipByUserAndWorkspace.load({
        userId: parent.createdBy,
        workspaceId: parent.workspaceId,
      });
    return membership?.title ?? null;
  },
};

export const relatedAttendeeFieldResolvers: RelatedAttendeeResolvers = {
  attendee: async (parent, _args, ctx) => {
    const attendee = await ctx.loaders.attendeeById.load(
      parent.relatedAttendeeId,
    );
    if (
      !attendee ||
      attendee.workspaceId !== parent.workspaceId ||
      attendee.eventId !== parent.eventId
    ) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Related attendee could not be resolved",
      );
    }
    return toAttendeeParent(attendee);
  },
};

export const assignedItemFieldResolvers: AssignedItemResolvers = {
  item: async (parent, _args, ctx) => {
    await requireAssignedItemReadPermission(ctx, parent);
    const item = await loadRequired(
      ctx.loaders.itemById.load(parent.itemId),
      "Assigned item could not be resolved",
    );
    if (
      item.workspaceId !== parent.workspaceId ||
      item.eventId !== parent.eventId
    ) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Assigned item ownership mismatch",
      );
    }
    return toItemParent(item);
  },
  eventDate: async (parent, _args, ctx) => {
    await requireAssignedItemReadPermission(ctx, parent);
    if (!parent.eventDateId) return null;
    const date = await ctx.loaders.eventDateById.load(parent.eventDateId);
    if (!date) return null;
    if (
      date.workspaceId !== parent.workspaceId ||
      date.eventId !== parent.eventId
    ) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Assigned item date ownership mismatch",
      );
    }
    return toGraphQLEventDate(date);
  },
  createdBy: async (parent, _args, ctx) => {
    await requireAssignedItemReadPermission(ctx, parent);
    if (!parent.createdBy) return null;
    const row = await ctx.loaders.userById.load(parent.createdBy);
    return row ? toUser(toAuthUser(row)) : null;
  },
  issuedBy: async (parent, _args, ctx) => {
    await requireAssignedItemReadPermission(ctx, parent);
    if (parent.issuedByActorType !== "user" || !parent.issuedByActorId) {
      return null;
    }
    const row = await ctx.loaders.userById.load(parent.issuedByActorId);
    return row ? toUser(toAuthUser(row)) : null;
  },
};

export const checkInFieldResolvers: CheckInResolvers = {
  checkedInBy: async (parent, _args, ctx) => {
    if (parent.checkedInByActorType !== "user" || !parent.checkedInByActorId) {
      return null;
    }
    const row = await ctx.loaders.userById.load(parent.checkedInByActorId);
    return row ? toUser(toAuthUser(row)) : null;
  },
  eventDate: async (parent, _args, ctx) => {
    if (!parent.eventDateId) return null;
    const date = await ctx.loaders.eventDateById.load(parent.eventDateId);
    if (!date) return null;
    if (
      date.workspaceId !== parent.workspaceId ||
      date.eventId !== parent.eventId
    ) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Check-in date ownership mismatch",
      );
    }
    return toGraphQLEventDate(date);
  },
};
