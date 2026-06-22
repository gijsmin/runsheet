import type {
  EventResolvers,
  CheckInDateScope as GraphQLCheckInDateScope,
  CheckInRosterFilter as GraphQLCheckInRosterFilter,
  CheckInStateFilter as GraphQLCheckInStateFilter,
} from "@generated/resolvers";
import {
  type AttendeesConnectionCursor,
  type CheckInDateScopeValue,
  type CheckInRosterFilter,
  type CheckInRosterItemSummary,
  type CheckInStateFilterValue,
  decodeAttendeesCursor,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import {
  requireEventPermission,
  resolveEventPermissions,
} from "@/modules/events/helpers/permissions";
import { fromGqlAttendeeStatus } from "../helpers/graphql-enums";
import type { CheckInRosterConnectionParent } from "../mapper";
import { toAttendeeParent } from "../mapper";

const DEFAULT_FIRST = 25;
const MAX_FIRST = 100;

const EMPTY_ITEM_SUMMARY: CheckInRosterItemSummary = {
  assigned: 0,
  issued: 0,
  issuable: 0,
};

/**
 * `Event.checkInRoster` (0035). A server-filtered, cursor-paginated attendee
 * roster for the live check-in surface. Gated by `checkin.view` (the parent is
 * an authorized `EventParent`, so workspace/event scope is derived from it, never
 * a client hint). Per-row remark + item-progress counts are batched per page
 * (permission-aware: remark counts need `attendee.remarks.view`, item counts need
 * item read); `facets` are computed lazily by the connection field resolver.
 */
export const eventCheckInRosterResolver: NonNullable<
  EventResolvers["checkInRoster"]
> = async (parent, args, ctx): Promise<CheckInRosterConnectionParent> => {
  await requireEventPermission(ctx, {
    workspaceId: parent.workspaceId,
    eventId: parent.id,
    requiredKey: "checkin.view",
  });

  const first = parseFirst(args.first);
  const cursor = parseCursor(args.after);
  const filter = toRepoFilter(args.filter);

  const page = await ctx.repos.checkInRoster.listRosterConnectionForEvent({
    workspaceId: parent.workspaceId,
    eventId: parent.id,
    filter,
    limit: first,
    cursor,
  });

  const attendeeIds = page.rows.map((row) => row.id);
  const permissions = await resolveEventPermissions(ctx, {
    workspaceId: parent.workspaceId,
    eventId: parent.id,
  });
  const canReadRemarks = permissions.has("attendee.remarks.view");
  const canReadItems =
    permissions.has("item.view") || permissions.has("item.assign");

  // The two per-page count reads are independent — run them concurrently.
  const [remarkCounts, itemSummaries] = await Promise.all([
    canReadRemarks
      ? ctx.repos.checkInRoster.remarkCountsByAttendeeIds(attendeeIds)
      : new Map<string, number>(),
    canReadItems
      ? ctx.repos.checkInRoster.itemSummariesByAttendeeIds({
          attendeeIds,
          eventDateId: filter.eventDateId ?? null,
        })
      : new Map<string, CheckInRosterItemSummary>(),
  ]);

  return {
    workspaceId: parent.workspaceId,
    eventId: parent.id,
    filter,
    edges: page.rows.map((row, index) => ({
      cursor: page.cursors[index] ?? "",
      node: toAttendeeParent(row),
      remarkCount: remarkCounts.get(row.id) ?? 0,
      itemSummary: itemSummaries.get(row.id) ?? EMPTY_ITEM_SUMMARY,
    })),
    pageInfo: {
      hasNextPage: page.hasNextPage,
      endCursor: page.endCursor,
    },
    totalCount: page.totalCount,
  };
};

const parseFirst = (first: number | null | undefined): number => {
  const value = first ?? DEFAULT_FIRST;
  if (!Number.isInteger(value) || value < 1 || value > MAX_FIRST) {
    throw new ApiError("INVALID_INPUT", "Invalid page size");
  }
  return value;
};

const parseCursor = (
  after: string | null | undefined,
): AttendeesConnectionCursor | null => {
  if (!after) return null;
  const cursor = decodeAttendeesCursor(after);
  if (!cursor) throw new ApiError("INVALID_INPUT", "Invalid cursor");
  return cursor;
};

const toRepoFilter = (
  filter: GraphQLCheckInRosterFilter | null | undefined,
): CheckInRosterFilter => {
  const search = filter?.search?.trim();
  return {
    ...(filter?.guestlistId ? { guestlistId: filter.guestlistId } : {}),
    ...(filter?.eventDateId ? { eventDateId: filter.eventDateId } : {}),
    ...(filter?.status ? { status: fromGqlAttendeeStatus(filter.status) } : {}),
    ...(filter?.checkInState
      ? { checkInState: fromGqlCheckInState(filter.checkInState) }
      : {}),
    ...(filter?.dateScope
      ? { dateScope: fromGqlDateScope(filter.dateScope) }
      : {}),
    ...(search ? { search } : {}),
  };
};

const fromGqlCheckInState = (
  state: GraphQLCheckInStateFilter,
): CheckInStateFilterValue => {
  switch (state) {
    case "CHECKED_IN":
      return "checked_in";
    case "NOT_CHECKED_IN":
      return "not_checked_in";
    case "ISSUES":
      return "issues";
  }
};

const fromGqlDateScope = (
  scope: GraphQLCheckInDateScope,
): CheckInDateScopeValue => {
  switch (scope) {
    case "EVERYONE":
      return "everyone";
    case "ATTENDING":
      return "attending";
    case "NOT_ATTENDING":
      return "not_attending";
  }
};
