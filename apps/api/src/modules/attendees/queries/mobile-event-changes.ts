import type { QueryResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { assertNonDeleted } from "@/core/errors/assertions";
import { requireAuth } from "@/core/graphql/guards";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import {
  encodeMobileEventChangesCursor,
  parseMobileEventChangesCursor,
} from "../helpers/mobile-changes-cursor";
import { toAttendeeParent } from "../mapper";

const MAX_FIRST = 100;

/**
 * Event-scoped incremental attendee change feed for the mobile offline sync.
 * Keysets over `(updated_at ASC, id ASC)` — every attendee-affecting mutation
 * bumps `version` + `updated_at`, so paging from a stored cursor yields exactly
 * the rows changed since then, INCLUDING soft-deleted tombstones (non-null
 * `deletedAt`). Workspace context is derived from the loaded event, never a
 * client hint; requires `attendee.view` on the event.
 */
export const mobileEventChangesResolver: NonNullable<
  QueryResolvers["mobileEventChanges"]
> = async (_parent, args, ctx) => {
  requireAuth(ctx);

  const event = await ctx.loaders.eventById.load(args.eventId);
  assertNonDeleted(event, "Event not found");

  await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId: event.id,
    requiredKey: "attendee.view",
  });

  if (
    !Number.isInteger(args.first) ||
    args.first < 1 ||
    args.first > MAX_FIRST
  ) {
    throw new ApiError("INVALID_INPUT", "Invalid page size");
  }
  const after = parseMobileEventChangesCursor(args.after);

  const page = await ctx.repos.attendees.listChangedForEvent({
    eventId: event.id,
    after,
    limit: args.first,
  });

  const edges = page.rows.map((row, index) => ({
    node: toAttendeeParent(row),
    cursor: encodeMobileEventChangesCursor({
      updatedAtIso: page.cursorUpdatedAts[index] ?? "",
      id: row.id,
    }),
  }));

  return {
    edges,
    pageInfo: {
      hasNextPage: page.hasNextPage,
      endCursor: edges.at(-1)?.cursor ?? null,
    },
    serverTime: new Date(),
  };
};
