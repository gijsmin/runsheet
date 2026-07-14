import { randomUUID } from "node:crypto";
import type { MutationResolvers } from "@generated/resolvers";
import type { CreateAssignedItemInput } from "@runsheet/database";
import { assignItemInputSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import {
  requireEventPermission,
  resolveEventPermissions,
} from "@/modules/events/helpers/permissions";
import { recordAssignedItemCreated } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import { resolveAssignableItem } from "../helpers/assign-eligibility";
import { formatActivityEventDateLabel } from "../helpers/assigned-item-activity-meta";
import { freshAttendeeParent } from "../helpers/fresh-attendee";
import {
  type AttendeeIdempotencyArgs,
  runWithAttendeeIdempotency,
  withAttendeeIdempotencyRace,
} from "../helpers/idempotency";

/**
 * Internal assignment of an item to an attendee (`item.assign`). Eligibility is
 * derived from the 0027 item record via `resolveAssignableItem` (item not
 * deleted + same event, assignment scope includes attendees, guestlist targeting
 * allows the attendee's current guestlist, and the optional `event_date_id`
 * respects the item's date scoping).
 *
 * `quantity` (>=1) expands to N rows — one row = one unit. The new rows' status
 * is permission-aware: when `approvalIntent` is omitted it defaults to `approved`
 * if the caller holds `item.approve`, otherwise `pending`. An explicit intent
 * always wins (`PENDING_REVIEW` → `pending`, `APPROVED` → `approved`). Creating
 * `approved` rows (explicit or by default) requires `item.approve`, checked
 * before any write, so a denied approve writes no rows and no activity. Each
 * created row records `assigned_item.created`. All rows + activity commit in one
 * transaction.
 *
 * Alone among the item mutations, this one is not idempotent by construction: a
 * retry after a lost response would create a second set of copies. A replayed
 * `clientOperationId` therefore returns the attendee without assigning again.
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
  // `approvalIntent` is API language; map it to the stored status enum. The
  // default is permission-aware: a caller who can approve creates `approved`
  // rows, everyone else creates review-first `pending` rows. An explicit intent
  // overrides the default. The unioned workspace∪event permission set is
  // resolved once (no throw) so the default branch can read `item.approve`.
  const permissions = await resolveEventPermissions(ctx, {
    workspaceId,
    eventId: event.id,
  });
  const canApprove = permissions.has("item.approve");
  const status =
    parsed.approvalIntent === "APPROVED"
      ? "approved"
      : parsed.approvalIntent === "PENDING_REVIEW"
        ? "pending"
        : canApprove
          ? "approved"
          : "pending";
  // Creating `approved` rows is an approval action, so it requires `item.approve`
  // on top of `item.assign`. Only an explicit `APPROVED` intent can reach this
  // branch without the permission (the default `approved` implies `canApprove`).
  // Enforced before the transaction, so a forbidden approve writes nothing.
  if (status === "approved" && !canApprove) {
    throw new ApiError("FORBIDDEN", "Missing permission", {
      details: { permission: "item.approve" },
    });
  }

  assertEventEditable(event);

  const idempotency: AttendeeIdempotencyArgs = {
    repos: ctx.repos,
    workspaceId,
    userId: actorUserId,
    clientOperationId: parsed.clientOperationId,
    operationType: "assignItem",
    // The stored status is derived from the caller's permissions, not the input,
    // so it stays out of the identity — the same request from the same client is
    // the same operation whatever it resolved to.
    payload: {
      attendeeId,
      itemId: parsed.itemId,
      eventDateId,
      quantity: parsed.quantity,
      approvalIntent: parsed.approvalIntent ?? null,
    },
  };

  const outcome = await withAttendeeIdempotencyRace(idempotency, () =>
    ctx.db.transaction(async ({ repos }) =>
      runWithAttendeeIdempotency({ ...idempotency, repos }, async () => {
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
          createdBy: actorUserId,
        };
        // One row = one unit (spec 0029): quantity N expands to N identical rows.
        const created = await repos.assignedItems.createMany(
          Array.from({ length: parsed.quantity }, () => row),
        );
        // Child-table write: move the attendee's offline-sync watermark with it.
        await repos.attendees.touch(locked.id, { updatedBy: actorUserId });

        // One group id for the whole quantity-N assign, plus the item/date
        // snapshot, so the per-unit `created` rows collapse to one Activity row.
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
        return { attendeeId: locked.id };
      }),
    ),
  );

  ctx.loaders.assignedItemsByAttendeeId.clear(attendee.id);
  return freshAttendeeParent(ctx, outcome.attendeeId);
};
