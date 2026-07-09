import type { Repositories } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import { recordUserActivity } from "@/core/activity/record";

type ReviewRowInput = { id: string; reviewNote?: string | null | undefined };

type ReviewRowContext = {
  workspaceId: string;
  eventId: string;
  orderId: string;
  actorUserId: string;
};

/**
 * Declines order child rows with an optional current reviewer note
 * (spec 0032 D6) as part of request-changes. Only pending rows flip; rows in
 * any other state are rejected so the reviewer never silently overrides a
 * finished decision. Task 06 extends this seam with the shipped transition
 * helpers and the note-clear rule for partner corrections.
 */
export const declineOrderRows = async (
  repos: Repositories,
  ctxArgs: ReviewRowContext,
  rows: {
    attendeeRows?: readonly ReviewRowInput[] | undefined;
    itemRows?: readonly ReviewRowInput[] | undefined;
  },
): Promise<number> => {
  let declined = 0;

  for (const rowInput of rows.attendeeRows ?? []) {
    const attendee = await repos.attendees.findById(rowInput.id);
    if (
      !attendee ||
      attendee.deletedAt !== null ||
      attendee.orderId !== ctxArgs.orderId
    ) {
      throw new ApiError("NOT_FOUND", "Attendee not found on this order");
    }
    if (attendee.status !== "pending") {
      throw new ApiError(
        "INVALID_INPUT",
        "Only pending attendees can be declined with a change request",
      );
    }
    await repos.attendees.update(attendee.id, {
      status: "declined",
      reviewNote: rowInput.reviewNote ?? null,
      updatedBy: ctxArgs.actorUserId,
    });
    await recordUserActivity(repos, {
      workspaceId: ctxArgs.workspaceId,
      eventId: ctxArgs.eventId,
      actorUserId: ctxArgs.actorUserId,
      type: "attendee.declined",
      targetType: "attendee",
      targetId: attendee.id,
      metadata: {
        order_id: ctxArgs.orderId,
        ...(rowInput.reviewNote ? { review_note: { changed: true } } : {}),
      },
    });
    declined += 1;
  }

  for (const rowInput of rows.itemRows ?? []) {
    const row = await repos.assignedItems.findById(rowInput.id);
    if (!row || row.deletedAt !== null || row.orderId !== ctxArgs.orderId) {
      throw new ApiError("NOT_FOUND", "Item request not found on this order");
    }
    if (row.status !== "pending") {
      throw new ApiError(
        "INVALID_INPUT",
        "Only pending item requests can be declined with a change request",
      );
    }
    await repos.assignedItems.updateStatusByIds({
      ids: [row.id],
      status: "declined",
      fromStatus: "pending",
    });
    if (rowInput.reviewNote !== undefined) {
      await repos.assignedItems.setReviewNote({
        id: row.id,
        reviewNote: rowInput.reviewNote ?? null,
      });
    }
    await recordUserActivity(repos, {
      workspaceId: ctxArgs.workspaceId,
      eventId: ctxArgs.eventId,
      actorUserId: ctxArgs.actorUserId,
      type: "assigned_item.declined",
      targetType: "assigned_item",
      targetId: row.id,
      metadata: {
        order_id: ctxArgs.orderId,
        scope: row.scope,
        ...(rowInput.reviewNote ? { review_note: { changed: true } } : {}),
      },
    });
    declined += 1;
  }

  return declined;
};
