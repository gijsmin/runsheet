import type {
  AssignedItem,
  AttendeeRemark,
  Repositories,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { type ResolvedAttendee, requireAttendeeForMutation } from "./access";

/**
 * Sub-record mutation resolution helpers.
 *
 * Remark and assigned-item mutations are keyed by the sub-record id, not the
 * attendee id, so they first load the sub-record, derive its `attendeeId`, and
 * THEN run the shared attendee -> event -> workspace ownership chain via
 * `requireAttendeeForMutation`. Workspace/event context is always derived from
 * the resolved attendee's event, never from a client hint, so a cross-workspace
 * caller is rejected by the downstream `requireEventPermission` with `FORBIDDEN`.
 *
 * A missing sub-record is `NOT_FOUND`. The sub-record's denormalized
 * `workspace_id`/`event_id` are re-checked against the resolved attendee so a row
 * that somehow points at a foreign attendee can never leak across tenants.
 */

export type ResolvedAttendeeRemark = ResolvedAttendee & {
  remark: AttendeeRemark;
};

/**
 * Loads an attendee remark by id, resolves its owning attendee, and asserts the
 * full ownership chain. Soft-deleted remarks are treated as missing.
 */
export const requireAttendeeRemarkForMutation = async (
  ctx: GraphQLContext,
  remarkId: string,
): Promise<ResolvedAttendeeRemark> => {
  const remark = await ctx.repos.attendeeRemarks.findById(remarkId);
  if (!remark || remark.deletedAt !== null) {
    throw new ApiError("NOT_FOUND", "Attendee remark not found");
  }

  const resolved = await requireAttendeeForMutation(ctx, remark.attendeeId);
  if (
    remark.workspaceId !== resolved.workspaceId ||
    remark.eventId !== resolved.event.id
  ) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Attendee remark ownership mismatch",
    );
  }
  return { ...resolved, remark };
};

export type ResolvedAssignedItem = ResolvedAttendee & {
  assignedItem: AssignedItem;
};

/**
 * Loads an assigned item by id, resolves its owning attendee, and asserts the
 * full ownership chain. Soft-deleted (already-removed) rows are treated as
 * missing so a second remove is a clean `NOT_FOUND`.
 */
export const requireAssignedItemForMutation = async (
  ctx: GraphQLContext,
  assignedItemId: string,
): Promise<ResolvedAssignedItem> => {
  const assignedItem = await ctx.repos.assignedItems.findById(assignedItemId);
  if (!assignedItem || assignedItem.deletedAt !== null) {
    throw new ApiError("NOT_FOUND", "Assigned item not found");
  }

  const resolved = await requireAttendeeForMutation(
    ctx,
    assignedItem.attendeeId,
  );
  if (
    assignedItem.workspaceId !== resolved.workspaceId ||
    assignedItem.eventId !== resolved.event.id
  ) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Assigned item ownership mismatch",
    );
  }
  return { ...resolved, assignedItem };
};

export type ResolvedAssignedItems = ResolvedAttendee & {
  assignedItems: AssignedItem[];
};

/** Re-loads a validated batch inside a mutation transaction. */
export const reloadAssignedItemsForMutation = async (
  repos: Repositories,
  args: {
    ids: readonly string[];
    attendeeId: string;
    eventId: string;
    workspaceId: string;
  },
): Promise<AssignedItem[]> => {
  const loaded = await Promise.all(
    args.ids.map((id) => repos.assignedItems.findById(id)),
  );
  const rows: AssignedItem[] = [];
  for (const row of loaded) {
    if (!row || row.deletedAt !== null) {
      throw new ApiError("NOT_FOUND", "Assigned item not found");
    }
    if (
      row.attendeeId !== args.attendeeId ||
      row.eventId !== args.eventId ||
      row.workspaceId !== args.workspaceId
    ) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Assigned item ownership mismatch",
      );
    }
    rows.push(row);
  }
  return rows;
};

/**
 * Batch sibling of {@link requireAssignedItemForMutation} for status
 * transitions (approve/decline/revoke/restore). Loads every id (de-duplicated,
 * non-deleted) and enforces the batch is a single attendee within a single
 * event/workspace before resolving the owning attendee. Rejects an empty list,
 * any missing/soft-deleted row, or ids spanning multiple attendees/events.
 */
export const requireAssignedItemsForMutation = async (
  ctx: GraphQLContext,
  assignedItemIds: readonly string[],
): Promise<ResolvedAssignedItems> => {
  const ids = [...new Set(assignedItemIds)];
  if (ids.length === 0) {
    throw new ApiError("INVALID_INPUT", "No assigned items provided");
  }

  const loaded = await Promise.all(
    ids.map((id) => ctx.repos.assignedItems.findById(id)),
  );
  const assignedItems: AssignedItem[] = [];
  for (const row of loaded) {
    if (!row || row.deletedAt !== null) {
      throw new ApiError("NOT_FOUND", "Assigned item not found");
    }
    assignedItems.push(row);
  }

  const first = assignedItems[0];
  if (!first) {
    throw new ApiError("INVALID_INPUT", "No assigned items provided");
  }
  if (assignedItems.some((row) => row.attendeeId !== first.attendeeId)) {
    throw new ApiError(
      "INVALID_INPUT",
      "Assigned items must belong to a single attendee",
    );
  }
  if (
    assignedItems.some(
      (row) =>
        row.workspaceId !== first.workspaceId || row.eventId !== first.eventId,
    )
  ) {
    throw new ApiError(
      "INVALID_INPUT",
      "Assigned items must belong to a single event",
    );
  }

  const resolved = await requireAttendeeForMutation(ctx, first.attendeeId);
  if (
    assignedItems.some(
      (row) =>
        row.workspaceId !== resolved.workspaceId ||
        row.eventId !== resolved.event.id,
    )
  ) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Assigned item ownership mismatch",
    );
  }
  return { ...resolved, assignedItems };
};
