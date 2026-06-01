import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { loadAttendee } from "../helpers/access";
import { toAttendeeParent } from "../mapper";

/**
 * Direct attendee lookup. Soft-deleted attendees ARE returned to authorized
 * viewers (restore/audit flows); default event lists still hide them unless
 * `includeDeleted`. Returns null for missing/cross-event rows; cross-workspace
 * access is rejected with FORBIDDEN by the event permission check.
 */
export const attendeeResolver: NonNullable<QueryResolvers["attendee"]> = async (
  _parent,
  { id },
  ctx,
) => {
  requireAuth(ctx);
  const loaded = await loadAttendee(ctx, id, { includeDeleted: true });
  if (!loaded) return null;

  await requireEventPermission(ctx, {
    workspaceId: loaded.event.workspaceId,
    eventId: loaded.event.id,
    requiredKey: "attendee.view",
  });

  return toAttendeeParent(loaded.attendee);
};
