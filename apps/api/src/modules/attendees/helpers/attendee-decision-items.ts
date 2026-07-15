import { randomUUID } from "node:crypto";
import type {
  AssignedItem,
  AttendeeStatus,
  Repositories,
} from "@runsheet/database";
import { clientOperationIdSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { toAttendeeParent } from "../mapper";
import { requireAttendeeForMutation } from "./access";
import {
  type AssignedItemActivityLookups,
  buildAssignedItemActivityLookups,
} from "./assigned-item-activity-meta";
import {
  type AttendeeIdempotencyArgs,
  runWithAttendeeIdempotency,
  withAttendeeIdempotencyRace,
} from "./idempotency";

/** Per-id activity writer (`recordAssignedItemApproved`/`Declined`). */
type RecordDecisionActivity = (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
    actorUserId: string;
    attendeeId: string;
    assignedItemId: string;
    itemId: string;
    itemName: string;
    eventDateId: string | null;
    eventDateLabel: string | null;
    groupId: string;
  },
) => Promise<void>;

/** Attendee-status activity writer (`recordAttendeeApproved`/`Declined`). */
type RecordAttendeeDecisionActivity = (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
    actorUserId: string;
    attendeeId: string;
    fromStatus: string;
    toStatus: string;
  },
) => Promise<void>;

/** The attendee's pending rows + audit snapshots. */
type PendingItemsDecision = {
  rows: AssignedItem[];
  lookups: AssignedItemActivityLookups;
};

/**
 * Loads the attendee's pending assigned items and their activity snapshots for
 * a combined attendee decision. Pending rows can never be issued (`isIssuable`
 * requires `approved`), and `pending -> approved|declined` are both legal
 * transitions, so no per-row transition or issued-lock checks are needed here.
 */
const loadPendingItemsDecision = async (
  repos: Repositories,
  args: { attendeeId: string; timezone: string },
): Promise<PendingItemsDecision> => {
  const rows = await repos.assignedItems.listByAttendeeIds({
    attendeeIds: [args.attendeeId],
    status: "pending",
  });
  const lookups = await buildAssignedItemActivityLookups(repos, {
    itemIds: rows.map((row) => row.itemId),
    eventDateIds: rows.map((row) => row.eventDateId),
    timezone: args.timezone,
  });
  return { rows, lookups };
};

/**
 * Transitions the loaded pending rows to `approved`/`declined` and records one
 * activity row per unit under a shared `groupId` (the feed collapses them into
 * one review decision). Must run inside the attendee-decision transaction.
 * The `fromStatus: "pending"` predicate skips rows transitioned between the
 * load and this write; activity is recorded only for rows actually updated.
 */
const writePendingItemsDecision = async (
  repos: Repositories,
  args: {
    decision: PendingItemsDecision;
    status: "approved" | "declined";
    record: RecordDecisionActivity;
    workspaceId: string;
    eventId: string;
    actorUserId: string;
    attendeeId: string;
  },
): Promise<void> => {
  const { rows, lookups } = args.decision;
  if (rows.length === 0) return;

  const updated = await repos.assignedItems.updateStatusByIds({
    ids: rows.map((row) => row.id),
    status: args.status,
    fromStatus: "pending",
  });

  const groupId = randomUUID();
  for (const item of updated) {
    await args.record(repos, {
      workspaceId: args.workspaceId,
      eventId: args.eventId,
      actorUserId: args.actorUserId,
      attendeeId: args.attendeeId,
      assignedItemId: item.id,
      itemId: item.itemId,
      itemName: lookups.itemNameFor(item.itemId),
      eventDateId: item.eventDateId,
      eventDateLabel: lookups.eventDateLabelFor(item.eventDateId),
      groupId,
    });
  }
};

/**
 * Shared flow for `approveAttendee`/`declineAttendee`: auth → attendee
 * permission → (with `includeItems`) `item.approve` → event editable → one
 * transaction flipping the attendee status and resolving all pending assigned
 * items to the same decision.
 *
 * - `includeItems` without `item.approve` fails closed (FORBIDDEN); the
 *   dashboard only sends it when the viewer holds the key.
 * - A client operation id makes an ambiguous retry exactly-once. A later
 *   intentional call with a new id may still resolve newly pending items.
 * - Item activity rows share one `groupId`; approved/issued/revoked/declined
 *   rows are never touched (only `pending` is selected).
 */
export const applyAttendeeDecision = async (
  ctx: GraphQLContext,
  args: {
    attendeeId: string;
    includeItems: boolean | null | undefined;
    clientOperationId: string | null | undefined;
    target: Extract<AttendeeStatus, "approved" | "declined">;
    attendeePermissionKey: "attendee.approve" | "attendee.decline";
    recordAttendee: RecordAttendeeDecisionActivity;
    recordItem: RecordDecisionActivity;
  },
): Promise<ReturnType<typeof toAttendeeParent>> => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    args.attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: args.attendeePermissionKey,
  });
  if (args.includeItems) {
    await requireEventPermission(ctx, {
      workspaceId,
      eventId: event.id,
      requiredKey: "item.approve",
    });
  }
  assertEventEditable(event);

  const actorUserId = ctx.user.id;
  const clientOperationId =
    args.clientOperationId == null
      ? undefined
      : parseInput(clientOperationIdSchema, args.clientOperationId);
  const idempotency: AttendeeIdempotencyArgs = {
    repos: ctx.repos,
    workspaceId,
    userId: actorUserId,
    clientOperationId,
    operationType:
      args.target === "approved" ? "approveAttendee" : "declineAttendee",
    payload: {
      attendeeId: args.attendeeId,
      includeItems: args.includeItems === true,
    },
  };
  const applied = { itemRows: false };

  const outcome = await withAttendeeIdempotencyRace(idempotency, () =>
    ctx.db.transaction(async ({ repos }) =>
      runWithAttendeeIdempotency({ ...idempotency, repos }, async () => {
        const locked = await repos.attendees.lockById(attendee.id);
        if (!locked || locked.deletedAt !== null) {
          throw new ApiError("NOT_FOUND", "Attendee not found");
        }
        const decision = args.includeItems
          ? await loadPendingItemsDecision(repos, {
              attendeeId: locked.id,
              timezone: event.timezone,
            })
          : null;
        applied.itemRows = (decision?.rows.length ?? 0) > 0;

        if (locked.status !== args.target) {
          const updated = await repos.attendees.update(locked.id, {
            status: args.target,
            updatedBy: actorUserId,
          });
          await args.recordAttendee(repos, {
            workspaceId,
            eventId: event.id,
            actorUserId,
            attendeeId: locked.id,
            fromStatus: locked.status,
            toStatus: updated.status,
          });
        }
        if (decision && decision.rows.length > 0) {
          await writePendingItemsDecision(repos, {
            decision,
            status: args.target,
            record: args.recordItem,
            workspaceId,
            eventId: event.id,
            actorUserId,
            attendeeId: locked.id,
          });
          // Already-at-target + child writes need their own sync watermark.
          if (locked.status === args.target) {
            await repos.attendees.touch(locked.id, {
              updatedBy: actorUserId,
            });
          }
        }
        return { attendeeId: locked.id };
      }),
    ),
  );

  if (applied.itemRows) {
    ctx.loaders.assignedItemsByAttendeeId.clear(attendee.id);
  }

  const current = await ctx.repos.attendees.findById(outcome.attendeeId);
  if (!current || current.deletedAt !== null) {
    throw new ApiError("NOT_FOUND", "Attendee not found");
  }
  return toAttendeeParent(current);
};
