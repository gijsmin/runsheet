import { useCallback } from "react";
import { AccessibilityInfo } from "react-native";
import { getDb } from "@/db/client";
import { useLocalQuery } from "@/db/use-local-query";
import { newLocalId } from "@/lib/ids";
import {
  type OutboxActionScope,
  useAfterOutboxChange,
} from "@/sync/use-after-outbox-change";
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
  assignItemsLocal,
  cancelUnsentAssignLocal,
} from "../repositories/assigned-item-write-repository";
import { listAssignableItems } from "../repositories/item-catalog-repository";

/** An attendee's items, grouped, plus the catalog the Add sheet offers. */
export const useAttendeeItems = (
  attendeeLocalId: string,
  scope: OutboxActionScope | null,
): { groups: readonly ItemGroup[]; catalog: readonly CatalogItem[] } => {
  const scopeKey = scope
    ? `${scope.accountId}:${scope.workspaceId}:${scope.eventId}`
    : null;
  const groups = useLocalQuery(
    (db) => ({
      scopeKey,
      rows: scope
        ? groupAssignedUnits(listAssignedUnits(db, attendeeLocalId, scope))
        : [],
    }),
    [attendeeLocalId, scopeKey],
    scope ? [`attendees:${scope.eventId}`, "outbox"] : [],
  );
  const catalog = useLocalQuery(
    (db) => ({
      scopeKey,
      rows: scope ? listAssignableItems(db, scope) : [],
    }),
    [scopeKey],
    scope ? [`attendees:${scope.eventId}`] : [],
  );
  return {
    groups: groups.data?.scopeKey === scopeKey ? groups.data.rows : [],
    catalog: catalog.data?.scopeKey === scopeKey ? catalog.data.rows : [],
  };
};

/**
 * Pending units for the attendee-decision scope line. Naturally 0 for a viewer
 * who cannot read items — their pull never carried assigned-item rows. Counts
 * only intent-free units — the same rule the decision uses when it marks
 * units — so the caption never promises more than the decision resolves.
 */
export const usePendingUnitCount = (
  attendeeLocalId: string,
  scope: OutboxActionScope | null,
): number => {
  const scopeKey = scope
    ? `${scope.accountId}:${scope.workspaceId}:${scope.eventId}`
    : null;
  const result = useLocalQuery(
    (db) => ({
      scopeKey,
      count: scope
        ? listAssignedUnits(db, attendeeLocalId, scope).filter(
            (unit) => unit.status === "PENDING" && unit.pendingOp === null,
          ).length
        : 0,
    }),
    [attendeeLocalId, scopeKey],
    scope ? [`attendees:${scope.eventId}`, "outbox"] : [],
  );
  return result.data?.scopeKey === scopeKey ? result.data.count : 0;
};

type ItemActionTarget = {
  localId: string;
  syncScope: OutboxActionScope;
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
  const { afterOutboxChange, isCurrentScope } = useAfterOutboxChange(
    target.syncScope,
  );

  const settle = useCallback(
    (announcement: string) => {
      haptic.success();
      AccessibilityInfo.announceForAccessibility(announcement);
      afterOutboxChange();
    },
    [afterOutboxChange],
  );

  const assign = useCallback(
    (item: CatalogItem, eventDateId: string | null, quantity: number) => {
      if (!isCurrentScope) return;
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
    [target.localId, target.canApprove, settle, isCurrentScope],
  );

  /** Commits every staged selection in ONE local transaction. */
  const assignBatch = useCallback(
    (
      selections: readonly {
        item: CatalogItem;
        eventDateId: string | null;
        quantity: number;
      }[],
    ) => {
      if (!isCurrentScope || selections.length === 0) return;
      assignItemsLocal(
        getDb(),
        selections.map((selection) => ({
          attendeeLocalId: target.localId,
          item: selection.item,
          eventDateId: selection.eventDateId,
          quantity: selection.quantity,
          approvalIntent: null,
          optimisticStatus: target.canApprove ? "APPROVED" : "PENDING",
          unitLocalIds: Array.from({ length: selection.quantity }, () =>
            newLocalId(),
          ),
          idempotencyKey: newLocalId(),
        })),
      );
      const units = selections.reduce((sum, entry) => sum + entry.quantity, 0);
      settle(`Added ${units} ${units === 1 ? "item" : "items"}`);
    },
    [target.localId, target.canApprove, settle, isCurrentScope],
  );

  /**
   * Applies a target quantity to an existing row. An increase reactivates
   * declined/revoked units first (an approval, so only with `item.approve`)
   * and assigns the remainder; a decrease cancels queued assigns, removes
   * pending requests, and revokes approved units oldest-first — the same
   * composition the dashboard's approved-quantity stepper performs.
   */
  const setQuantity = useCallback(
    (group: ItemGroup, item: CatalogItem | null, quantity: number) => {
      if (!isCurrentScope) return;
      const plan = planQuantityChange(group, quantity, {
        canApprove: target.canApprove,
      });
      if (plan.kind === "noop") return;

      if (plan.kind === "increase") {
        // Fresh units need the catalog row; without it only reactivation runs.
        if (plan.assignQuantity > 0 && !item) return;
        if (plan.reactivateIds.length > 0) {
          applyUnitOperationLocal(getDb(), "ITEM_APPROVE", {
            attendeeLocalId: target.localId,
            itemId: group.itemId,
            eventDateId: group.eventDateId,
            unitIds: plan.reactivateIds,
            idempotencyKey: newLocalId(),
          });
        }
        if (plan.assignQuantity > 0 && item) {
          assign(item, group.eventDateId, plan.assignQuantity);
          return;
        }
        settle(`Added ${plan.reactivateIds.length} ${group.itemName}`);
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
      if (plan.removePendingIds.length > 0) {
        applyUnitOperationLocal(getDb(), "ITEM_REMOVE", {
          attendeeLocalId: target.localId,
          itemId: group.itemId,
          eventDateId: group.eventDateId,
          unitIds: plan.removePendingIds,
          idempotencyKey: newLocalId(),
        });
      }
      if (plan.revokeIds.length > 0) {
        applyUnitOperationLocal(getDb(), "ITEM_REVOKE", {
          attendeeLocalId: target.localId,
          itemId: group.itemId,
          eventDateId: group.eventDateId,
          unitIds: plan.revokeIds,
          idempotencyKey: newLocalId(),
        });
      }
      settle(
        `Removed ${plan.unsentIds.length + plan.removePendingIds.length + plan.revokeIds.length} ${group.itemName}`,
      );
    },
    [assign, settle, target.localId, target.canApprove, isCurrentScope],
  );

  /**
   * The door-side override: approve a group's pending units and issue every
   * unit that is (or just became) issuable, in one tap. Two queued operations,
   * FIFO-ordered so the server approves before it issues — the same
   * composition the dashboard check-in page performs.
   */
  const approveAndIssue = useCallback(
    (group: ItemGroup) => {
      if (!isCurrentScope) return;
      const issueIds = [...group.pendingIds, ...group.issuableIds];
      if (group.pendingIds.length > 0) {
        applyUnitOperationLocal(getDb(), "ITEM_APPROVE", {
          attendeeLocalId: target.localId,
          itemId: group.itemId,
          eventDateId: group.eventDateId,
          unitIds: group.pendingIds,
          idempotencyKey: newLocalId(),
        });
      }
      if (issueIds.length > 0) {
        applyUnitOperationLocal(getDb(), "ITEM_ISSUE", {
          attendeeLocalId: target.localId,
          itemId: group.itemId,
          eventDateId: group.eventDateId,
          unitIds: issueIds,
          idempotencyKey: newLocalId(),
        });
      }
      settle(`Issued ${issueIds.length} ${group.itemName}`);
    },
    [target.localId, settle, isCurrentScope],
  );

  /**
   * Issues everything issuable across all groups — and, when the operator may
   * approve items, folds pending units in first ("Approve & issue all
   * available"). Each group keeps its own operations so coalescing and replay
   * behave exactly like single-group actions.
   */
  const issueAll = useCallback(
    (groups: readonly ItemGroup[], withPending: boolean) => {
      if (!isCurrentScope) return;
      let issuedCount = 0;
      for (const group of groups) {
        const pendingIds = withPending ? group.pendingIds : [];
        const issueIds = [...pendingIds, ...group.issuableIds];
        if (pendingIds.length > 0) {
          applyUnitOperationLocal(getDb(), "ITEM_APPROVE", {
            attendeeLocalId: target.localId,
            itemId: group.itemId,
            eventDateId: group.eventDateId,
            unitIds: pendingIds,
            idempotencyKey: newLocalId(),
          });
        }
        if (issueIds.length > 0) {
          applyUnitOperationLocal(getDb(), "ITEM_ISSUE", {
            attendeeLocalId: target.localId,
            itemId: group.itemId,
            eventDateId: group.eventDateId,
            unitIds: issueIds,
            idempotencyKey: newLocalId(),
          });
          issuedCount += issueIds.length;
        }
      }
      if (issuedCount > 0) settle(`Issued ${issuedCount} items`);
    },
    [target.localId, settle, isCurrentScope],
  );

  const unitAction = useCallback(
    (
      type: "ITEM_APPROVE" | "ITEM_DECLINE" | "ITEM_ISSUE" | "ITEM_UNDO_ISSUE",
      group: ItemGroup,
      unitIds: readonly string[],
      announcement: string,
    ) => {
      if (!isCurrentScope) return;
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
    [target.localId, settle, isCurrentScope],
  );

  return {
    assign,
    assignBatch,
    setQuantity,
    unitAction,
    approveAndIssue,
    issueAll,
  };
};
