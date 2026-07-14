import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { freshAttendeeParent } from "../helpers/fresh-attendee";
import { requireAttendeeRemarkForMutation } from "../helpers/references";

/**
 * Soft-deletes an attendee remark (`attendee.remarks.manage`; sets `deleted_at`,
 * the row is preserved). The remark is resolved by id first, then its owning
 * attendee runs the shared ownership/permission/editable chain.
 *
 * No activity is recorded: spec 0029 §Activity Log defines only
 * `attendee.remark_added` / `attendee.remark_updated` — there is NO
 * remark-deleted/removed activity type, so this mutation intentionally records
 * none.
 */
export const deleteAttendeeRemarkResolver: NonNullable<
  MutationResolvers["deleteAttendeeRemark"]
> = async (_parent, { remarkId }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId, remark } =
    await requireAttendeeRemarkForMutation(ctx, remarkId);

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.remarks.manage",
  });
  assertEventEditable(event);

  await ctx.db.transaction(async ({ repos }) => {
    await repos.attendeeRemarks.softDelete({
      id: remark.id,
      updatedBy: ctx.user.id,
    });
    // Child-table write: move the attendee's offline-sync watermark with it.
    await repos.attendees.touch(attendee.id, { updatedBy: ctx.user.id });
  });

  return freshAttendeeParent(ctx, attendee.id);
};
