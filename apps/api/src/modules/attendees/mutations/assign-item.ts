import type { MutationResolvers } from "@generated/resolvers";
import type { CreateAssignedItemInput } from "@runsheet/database";
import { assignItemInputSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAssignedItemCreated } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import { resolveAssignableItem } from "../helpers/assign-eligibility";
import { buildAssignedItemRows } from "../helpers/assigned-item-rows";
import { toAttendeeParent } from "../mapper";

/**
 * Internal assignment of an item to an attendee (`item.assign`). Eligibility is
 * derived from the 0027 item record via `resolveAssignableItem` (item not
 * deleted + same event, assignment scope includes attendees, guestlist targeting
 * allows the attendee's current guestlist, and the optional `event_date_id`
 * respects the item's date scoping).
 *
 * `quantity` (>=1) expands to N rows — one row = one unit — each created with
 * status `approved` (internal staff assignment is pre-approved). Spec 0029 only
 * ever sets `approved`; there is NO pending/declined/revoked path and no issuing
 * here. Each created row records `assigned_item.created`. All rows + activity
 * commit in one transaction.
 */
export const assignItemResolver: NonNullable<
  MutationResolvers["assignItem"]
> = async (_parent, { attendeeId, input }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "item.assign",
  });
  assertEventEditable(event);

  const parsed = parseInput(assignItemInputSchema, input);
  const eventDateId = parsed.eventDateId ?? null;
  const actorUserId = ctx.user.id;

  await ctx.db.transaction(async ({ repos }) => {
    const locked = await repos.attendees.lockById(attendee.id);
    if (!locked || locked.deletedAt !== null) {
      throw new ApiError("NOT_FOUND", "Attendee not found");
    }
    const { item } = await resolveAssignableItem({
      repos,
      attendee: locked,
      itemId: parsed.itemId,
      eventDateId,
    });

    const row: CreateAssignedItemInput = {
      workspaceId,
      eventId: event.id,
      attendeeId: locked.id,
      itemId: item.id,
      eventDateId,
      status: "approved",
      createdByUserId: actorUserId,
    };
    const created = await repos.assignedItems.createMany(
      buildAssignedItemRows(row, parsed.quantity),
    );

    for (const assigned of created) {
      await recordAssignedItemCreated(repos, {
        workspaceId,
        eventId: event.id,
        actorUserId,
        attendeeId: locked.id,
        assignedItemId: assigned.id,
        itemId: item.id,
        eventDateId,
        status: assigned.status,
      });
    }
  });

  return toAttendeeParent(attendee);
};
