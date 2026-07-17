import type { QueryResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { assertNonDeleted } from "@/core/errors/assertions";
import { requireAuth } from "@/core/graphql/guards";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import {
  cursorAtInstant,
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
  const endCursor = edges.at(-1)?.cursor ?? null;

  return {
    edges,
    pageInfo: { hasNextPage: page.hasNextPage, endCursor },
    resumeCursor: resolveResumeCursor({
      endCursor,
      lastUpdatedAtIso: page.cursorUpdatedAts.at(-1) ?? null,
      safeWatermarkIso: page.safeWatermarkIso,
    }),
    serverTime: new Date(),
  };
};

/**
 * The cursor the client persists. Pages whose newest row already sits behind the
 * lagged watermark are settled — no in-flight transaction can still commit into
 * them — so their `endCursor` is safe to keep and a full drain advances at full
 * speed. Only once a page reaches into the lag window does the watermark cap the
 * resume point, trading a small re-read for never stepping over a late commit.
 * Both timestamps share the repository's `to_char` format, so they compare as
 * strings.
 */
const resolveResumeCursor = (args: {
  endCursor: string | null;
  lastUpdatedAtIso: string | null;
  safeWatermarkIso: string | null;
}): string | null => {
  const { endCursor, lastUpdatedAtIso, safeWatermarkIso } = args;
  // An empty page moves nothing: the client keeps the cursor it already has.
  if (endCursor === null || lastUpdatedAtIso === null) return null;
  if (safeWatermarkIso === null) return endCursor;
  return lastUpdatedAtIso <= safeWatermarkIso
    ? endCursor
    : encodeMobileEventChangesCursor(cursorAtInstant(safeWatermarkIso));
};
