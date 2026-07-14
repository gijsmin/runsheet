import { useCallback } from "react";
import { AccessibilityInfo } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { useLocalQuery } from "@/db/use-local-query";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { newLocalId } from "@/lib/ids";
import { refreshOutboxCounts } from "@/sync/push-runner";
import { runSync } from "@/sync/sync-coordinator";
import { haptic } from "@/ui/haptics";
import type { CatalogItem } from "../item.types";
import {
  groupAssignedUnits,
  type ItemGroup,
  planQuantityChange,
} from "../lib/item-grouping";
import { listAssignedUnits } from "../repositories/assigned-item-repository";
import {
  applyUnitOperationLocal,
  assignItemLocal,
  cancelUnsentAssignLocal,
} from "../repositories/assigned-item-write-repository";
import { listAssignableItems } from "../repositories/item-catalog-repository";

/** An attendee's items, grouped, plus the catalog the Add sheet offers. */
export const useAttendeeItems = (
  attendeeLocalId: string,
  eventId: string | null,
): { groups: readonly ItemGroup[]; catalog: readonly CatalogItem[] } => {
  const groups = useLocalQuery(
    (db) => groupAssignedUnits(listAssignedUnits(db, attendeeLocalId)),
    [attendeeLocalId],
    eventId ? [`attendees:${eventId}`, "outbox"] : [],
  );
  const catalog = useLocalQuery(
    (db) => (eventId ? listAssignableItems(db, eventId) : []),
    [eventId],
    eventId ? [`attendees:${eventId}`] : [],
  );
  return { groups: groups.data ?? [], catalog: catalog.data ?? [] };
};

/**
 * Pending units for the attendee-decision scope line. Naturally 0 for a viewer
 * who cannot read items — their pull never carried assigned-item rows.
 */
export const usePendingUnitCount = (
  attendeeLocalId: string,
  eventId: string | null,
): number => {
  const result = useLocalQuery(
    (db) =>
      listAssignedUnits(db, attendeeLocalId).filter(
        (unit) => unit.status === "PENDING",
      ).length,
    [attendeeLocalId],
    eventId ? [`attendees:${eventId}`, "outbox"] : [],
  );
  return result.data ?? 0;
};

type ItemActionTarget = {
  localId: string;
  eventId: string;
  /** Whether the operator may create already-approved units. */
  canApprove: boolean;
};

/**
 * Item actions. Every one is an immediate local transaction plus a durable
 * outbox operation — the row flips on tap, and delivery is the sync layer's
 * problem. A burst of taps on one grouped row collapses into a single
 * operation, because the outbox keys item operations by that row.
 */
export const useItemActions = (target: ItemActionTarget) => {
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const user = state.phase === "authenticated" ? state.user : null;

  const settle = useCallback(
    (announcement: string) => {
      haptic.success();
      AccessibilityInfo.announceForAccessibility(announcement);
      refreshOutboxCounts(getDb());
      emitInvalidation(`attendees:${target.eventId}`, "outbox");
      if (!workspace || !user) return;
      void runSync(
        {
          accountId: user.id,
          workspaceId: workspace.id,
          workspaceSlug: workspace.slug,
          eventId: target.eventId,
        },
        "outbox-append",
      );
    },
    [target.eventId, workspace, user],
  );

  const assign = useCallback(
    (item: CatalogItem, eventDateId: string | null, quantity: number) => {
      assignItemLocal(getDb(), {
        attendeeLocalId: target.localId,
        item,
        eventDateId,
        quantity,
        // Leave the intent unset so the server applies its own permission-aware
        // default; mirror that default locally so the row reads honestly.
        approvalIntent: null,
        optimisticStatus: target.canApprove ? "APPROVED" : "PENDING",
        unitLocalIds: Array.from({ length: quantity }, () => newLocalId()),
        idempotencyKey: newLocalId(),
      });
      settle(`Added ${quantity} ${item.name}`);
    },
    [target.localId, target.canApprove, settle],
  );

  /** Applies a target quantity to an existing row: assign more, or drop unissued. */
  const setQuantity = useCallback(
    (group: ItemGroup, item: CatalogItem, quantity: number) => {
      const plan = planQuantityChange(group, quantity);
      if (plan.kind === "noop") return;

      if (plan.kind === "assign") {
        assign(item, group.eventDateId, plan.quantity);
        return;
      }
      if (plan.unsentIds.length > 0) {
        cancelUnsentAssignLocal(getDb(), {
          attendeeLocalId: target.localId,
          itemId: group.itemId,
          eventDateId: group.eventDateId,
          unitLocalIds: plan.unsentIds,
        });
      }
      if (plan.serverIds.length > 0) {
        applyUnitOperationLocal(getDb(), "ITEM_REMOVE", {
          attendeeLocalId: target.localId,
          itemId: group.itemId,
          eventDateId: group.eventDateId,
          unitIds: plan.serverIds,
          idempotencyKey: newLocalId(),
        });
      }
      settle(
        `Removed ${plan.unsentIds.length + plan.serverIds.length} ${group.itemName}`,
      );
    },
    [assign, settle, target.localId],
  );

  const unitAction = useCallback(
    (
      type: "ITEM_APPROVE" | "ITEM_DECLINE" | "ITEM_ISSUE" | "ITEM_UNDO_ISSUE",
      group: ItemGroup,
      unitIds: readonly string[],
      announcement: string,
    ) => {
      if (unitIds.length === 0) return;
      applyUnitOperationLocal(getDb(), type, {
        attendeeLocalId: target.localId,
        itemId: group.itemId,
        eventDateId: group.eventDateId,
        unitIds,
        idempotencyKey: newLocalId(),
      });
      settle(announcement);
    },
    [target.localId, settle],
  );

  return { assign, setQuantity, unitAction };
};
