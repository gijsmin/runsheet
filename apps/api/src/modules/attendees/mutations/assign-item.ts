import { randomUUID } from "node:crypto";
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
import { formatActivityEventDateLabel } from "../helpers/assigned-item-activity-meta";
import { buildAssignedItemRows } from "../helpers/assigned-item-rows";
import { toAttendeeParent } from "../mapper";

/**
 * Internal assignment of an item to an attendee (`item.assign`). Eligibility is
 * derived from the 0027 item record via `resolveAssignableItem` (item not
 * deleted + same event, assignment scope includes attendees, guestlist targeting
 * allows the attendee's current guestlist, and the optional `event_date_id`
 * respects the item's date scoping).
 *
 * `quantity` (>=1) expands to N rows — one row = one unit. The new rows' status
 * is review-first: `approvalIntent` defaults to `PENDING_REVIEW` → `pending`,
 * and `APPROVED` → `approved` is allowed only when the caller also holds
 * `item.approve` (checked before any write, so a denied approve-intent assign
 * writes no rows and no activity). Each created row records `assigned_item.created`.
 * All rows + activity commit in one transaction.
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

  const parsed = parseInput(assignItemInputSchema, input);
  const eventDateId = parsed.eventDateId ?? null;
  const actorUserId = ctx.user.id;
  // `approvalIntent` is API language; map it to the stored status enum. Creating
  // `approved` rows is an approval action, so it requires `item.approve` on top
  // of `item.assign`. Enforced here, before the transaction, so a forbidden
  // approve-intent assign never writes a row or an activity entry.
  const status = parsed.approvalIntent === "APPROVED" ? "approved" : "pending";
  if (status === "approved") {
    await requireEventPermission(ctx, {
      workspaceId,
      eventId: event.id,
      requiredKey: "item.approve",
    });
  }

  assertEventEditable(event);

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
      status,
      createdByUserId: actorUserId,
    };
    const created = await repos.assignedItems.createMany(
      buildAssignedItemRows(row, parsed.quantity),
    );

    // One group id for the whole quantity-N assign, plus the item/date snapshot,
    // so the per-unit `created` rows collapse to one grouped Activity row.
    const eventDate = eventDateId
      ? await repos.eventDates.findById(eventDateId)
      : null;
    const eventDateLabel = formatActivityEventDateLabel(
      eventDate,
      event.timezone,
    );
    const groupId = randomUUID();

    for (const assigned of created) {
      await recordAssignedItemCreated(repos, {
        workspaceId,
        eventId: event.id,
        actorUserId,
        attendeeId: locked.id,
        assignedItemId: assigned.id,
        itemId: item.id,
        itemName: item.name,
        eventDateId,
        eventDateLabel,
        groupId,
        status: assigned.status,
      });
    }
  });

  return toAttendeeParent(attendee);
};
