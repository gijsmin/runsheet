import { randomUUID } from "node:crypto";
import type {
  AssignedItem,
  AttendeeStatus,
  Repositories,
} from "@runsheet/database";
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

/** The attendee's pending rows + audit snapshots, loaded before the transaction. */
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
 * - Idempotent on the attendee: already at `target` records no duplicate
 *   attendee activity, but `includeItems` still resolves pending items
 *   (recovery from partial/older states). Early-returns only when the
 *   attendee is at `target` AND nothing is pending.
 * - Item activity rows share one `groupId`; approved/issued/revoked/declined
 *   rows are never touched (only `pending` is selected).
 */
export const applyAttendeeDecision = async (
  ctx: GraphQLContext,
  args: {
    attendeeId: string;
    includeItems: boolean | null | undefined;
    target: Extract<AttendeeStatus, "approved" | "declined">;
    /** Current reviewer note stored with a decline (spec 0032 D6). */
    reviewNote?: string | null;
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

  const decision = args.includeItems
    ? await loadPendingItemsDecision(ctx.repos, {
        attendeeId: attendee.id,
        timezone: event.timezone,
      })
    : null;

  if (attendee.status === args.target && !decision?.rows.length) {
    return toAttendeeParent(attendee);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    let row = attendee;
    if (attendee.status !== args.target) {
      row = await repos.attendees.update(attendee.id, {
        status: args.target,
        // Blank notes clear rather than store empty strings.
        ...(args.target === "declined" && args.reviewNote !== undefined
          ? { reviewNote: args.reviewNote?.trim() || null }
          : {}),
        updatedBy: ctx.user.id,
      });
      await args.recordAttendee(repos, {
        workspaceId,
        eventId: event.id,
        actorUserId: ctx.user.id,
        attendeeId: attendee.id,
        fromStatus: attendee.status,
        toStatus: row.status,
      });
    }
    if (decision) {
      await writePendingItemsDecision(repos, {
        decision,
        status: args.target,
        record: args.recordItem,
        workspaceId,
        eventId: event.id,
        actorUserId: ctx.user.id,
        attendeeId: attendee.id,
      });
    }
    return row;
  });

  if (decision?.rows.length) {
    ctx.loaders.assignedItemsByAttendeeId.clear(attendee.id);
  }

  return toAttendeeParent(updated);
};
