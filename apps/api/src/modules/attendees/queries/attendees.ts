import type { AttendeesFilter, EventResolvers } from "@generated/resolvers";
import {
  type AttendeesConnectionCursor,
  decodeAttendeesCursor,
  type ListAttendeesFilter,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { fromGqlAttendeeStatus } from "../helpers/graphql-enums";
import type { AttendeeConnectionParent } from "../mapper";
import { toAttendeeParent } from "../mapper";

const DEFAULT_FIRST = 25;
const MAX_FIRST = 100;

/**
 * `Event.attendees` connection. Uses the repository connection helper (not a
 * DataLoader) so per-event filter/search/pagination is honored, returns the
 * grouped-ordered page, and exposes `groupCounts`/`totalCount` as field
 * resolvers on the connection parent. The parent is already an authorized
 * `EventParent`, so workspace context is derived from it, never a client hint.
 */
export const eventAttendeesResolver: NonNullable<
  EventResolvers["attendees"]
> = async (parent, args, ctx): Promise<AttendeeConnectionParent> => {
  await requireEventPermission(ctx, {
    workspaceId: parent.workspaceId,
    eventId: parent.id,
    requiredKey: "attendee.view",
  });

  const first = parseFirst(args.first);
  const cursor = parseCursor(args.after);
  const filter = toRepoFilter(args.filter);

  const page = await ctx.repos.attendees.listConnectionForEvent({
    eventId: parent.id,
    filter,
    limit: first,
    cursor,
  });

  return {
    workspaceId: parent.workspaceId,
    eventId: parent.id,
    filter,
    edges: page.rows.map((row, index) => ({
      cursor: page.cursors[index] ?? "",
      node: toAttendeeParent(row),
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
  filter: AttendeesFilter | null | undefined,
): ListAttendeesFilter => {
  const search = filter?.search?.trim();
  return {
    includeDeleted: filter?.includeDeleted ?? false,
    ...(filter?.guestlistId ? { guestlistId: filter.guestlistId } : {}),
    ...(filter?.status ? { status: fromGqlAttendeeStatus(filter.status) } : {}),
    ...(search ? { search } : {}),
  };
};
