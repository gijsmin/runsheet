import { useTranslation } from "@runsheet/i18n";
import { useCallback } from "react";
import { useGuardedAction } from "@/lib/use-guarded-action";
import { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import { mapAssignedItemMutationErrorKey } from "@/modules/attendees/lib/assigned-items-errors";
import { approvalIntentForStatus } from "@/modules/attendees/lib/assigned-items-orchestration";
import {
  eligibleIdsForGroupAction,
  planAllocationsSave,
} from "@/modules/attendees/lib/attendee-detail-item-edit";
import type { AssignedItemGroup } from "@/modules/attendees/lib/attendee-detail-items";
import { planApprovedQuantityChange } from "@/modules/attendees/lib/item-assignment/approved-quantity";

type SuccessKey =
  | "updateSuccess"
  | "removeSuccess"
  | "approveSuccess"
  | "declineSuccess"
  | "revokeSuccess"
  | "reviewSuccess"
  | "issueSuccess"
  | "undoIssueSuccess";

/**
 * Thin attendee-detail adapter that turns grouped-row quick edits into the real
 * `assignItem` / `removeAssignedItem` / batch-status mutations. Quantity edits
 * are per **allocation** (one item + date); approve/decline/revoke/remove act on
 * the whole parent group. Each action is one operation: the calls run
 * sequentially, the attendee detail query is refetched afterwards (success or
 * failure — the mutations don't return the assignedItems collection), and a
 * single in-flight guard prevents duplicate/concurrent submissions. No
 * optimistic state. Planning lives in the pure `attendee-detail-item-edit`
 * helpers; this hook holds no UI.
 */
export const useAttendeeDetailItemActions = ({
  attendeeId,
  canApprove,
  refetch,
}: {
  /** Canonical attendee UUID (assign target). */
  attendeeId: string;
  /** `item.approve` — lets quantity increases on approved allocations add approved copies. */
  canApprove: boolean;
  /** Refetch the attendee detail query (network-only) after a mutation batch. */
  refetch: () => void;
}) => {
  const t = useTranslation();
  const mutations = useAssignedItemMutations();
  const { busyKey: busyGroupKey, run: runGuarded } = useGuardedAction({
    refetch,
  });

  const run = useCallback(
    (
      groupKey: string,
      operation: () => Promise<void>,
      successKey: SuccessKey,
    ): Promise<boolean> =>
      runGuarded(
        groupKey,
        operation,
        t(`attendees.items.${successKey}`),
        (error) => t(mapAssignedItemMutationErrorKey(error)),
      ),
    [runGuarded, t],
  );

  const saveAllocations = useCallback(
    (
      group: AssignedItemGroup,
      desiredByKey: ReadonlyMap<string, number>,
    ): Promise<boolean> =>
      run(
        group.groupKey,
        async () => {
          const plan = planAllocationsSave(group, desiredByKey, { canApprove });
          for (const removal of plan.toRemove) {
            await mutations.removeAssignedItem(removal.id);
          }
          for (const spec of plan.toAssign) {
            await mutations.assignItem(attendeeId, {
              itemId: spec.itemId,
              quantity: spec.quantity,
              approvalIntent: approvalIntentForStatus(spec.status),
              ...(spec.eventDateId ? { eventDateId: spec.eventDateId } : {}),
            });
          }
        },
        "updateSuccess",
      ),
    [attendeeId, canApprove, mutations, run],
  );

  const removeGroup = useCallback(
    (group: AssignedItemGroup): Promise<boolean> =>
      run(
        group.groupKey,
        async () => {
          for (const allocation of group.allocations) {
            for (const record of allocation.records) {
              // Issued copies are locked (0035) — remove never touches them.
              if (record.issuedAt) continue;
              await mutations.removeAssignedItem(record.id);
            }
          }
        },
        "removeSuccess",
      ),
    [mutations, run],
  );

  const statusAction = useCallback(
    (
      group: AssignedItemGroup,
      action: "approve" | "decline" | "revoke",
      mutate: (ids: string[]) => Promise<unknown>,
      successKey: SuccessKey,
    ): Promise<boolean> => {
      const ids = eligibleIdsForGroupAction(group, action);
      if (ids.length === 0) return Promise.resolve(false);
      return run(
        group.groupKey,
        async () => {
          await mutate(ids);
        },
        successKey,
      );
    },
    [run],
  );

  const approveGroup = useCallback(
    (group: AssignedItemGroup) =>
      statusAction(
        group,
        "approve",
        mutations.approveAssignedItems,
        "approveSuccess",
      ),
    [mutations, statusAction],
  );

  const declineGroup = useCallback(
    (group: AssignedItemGroup) =>
      statusAction(
        group,
        "decline",
        mutations.declineAssignedItems,
        "declineSuccess",
      ),
    [mutations, statusAction],
  );

  const revokeGroup = useCallback(
    (group: AssignedItemGroup) =>
      statusAction(
        group,
        "revoke",
        mutations.revokeAssignedItems,
        "revokeSuccess",
      ),
    [mutations, statusAction],
  );

  /**
   * Cell/bulk-scoped status change: approve/decline/revoke an explicit set of
   * copy ids (the allocation popover's own pending/approved copies, or every
   * visible pending copy). The backend accepts any subset and applies the
   * transition only to eligible copies; `busyKey` (a cell key or a bulk
   * sentinel) gates the triggering control. No-op for an empty id set.
   */
  const recordsAction = useCallback(
    (
      busyKey: string,
      assignedItemIds: string[],
      mutate: (ids: string[]) => Promise<unknown>,
      successKey: SuccessKey,
    ): Promise<boolean> => {
      if (assignedItemIds.length === 0) return Promise.resolve(false);
      return run(
        busyKey,
        async () => {
          await mutate(assignedItemIds);
        },
        successKey,
      );
    },
    [run],
  );

  const approveRecords = useCallback(
    (busyKey: string, ids: string[]) =>
      recordsAction(
        busyKey,
        ids,
        mutations.approveAssignedItems,
        "approveSuccess",
      ),
    [mutations, recordsAction],
  );

  const declineRecords = useCallback(
    (busyKey: string, ids: string[]) =>
      recordsAction(
        busyKey,
        ids,
        mutations.declineAssignedItems,
        "declineSuccess",
      ),
    [mutations, recordsAction],
  );

  const revokeRecords = useCallback(
    (busyKey: string, ids: string[]) =>
      recordsAction(
        busyKey,
        ids,
        mutations.revokeAssignedItems,
        "revokeSuccess",
      ),
    [mutations, recordsAction],
  );

  // Issue / undo-issue (0035), gated by `item.issue`. The cell popover passes its
  // issuable/issued copy ids; the row menu passes the whole group's issuable ids
  // ("issue remaining"). Both run through the shared records runner.
  const issueRecords = useCallback(
    (busyKey: string, ids: string[]) =>
      recordsAction(busyKey, ids, mutations.issueAssignedItems, "issueSuccess"),
    [mutations, recordsAction],
  );

  const undoIssueRecords = useCallback(
    (busyKey: string, ids: string[]) =>
      recordsAction(
        busyKey,
        ids,
        mutations.undoIssueAssignedItems,
        "undoIssueSuccess",
      ),
    [mutations, recordsAction],
  );

  /**
   * 0035 check-in "Approve & issue": approve the pending copies, then issue every
   * targeted copy (`issueIds` = the just-approved ids plus any already-approved
   * unissued ids), under one in-flight guard with a single refetch. Requires
   * `item.approve` + `item.issue`. The item lifecycle is unchanged — this is a
   * composition of the two existing mutations, not a relaxed issuing rule. A
   * mid-sequence failure leaves rows approved-unissued (safe, visible): the
   * operator can retry Issue. No-op for an empty `issueIds` set.
   */
  const approveAndIssueRecords = useCallback(
    (
      busyKey: string,
      ids: { approveIds: readonly string[]; issueIds: readonly string[] },
    ): Promise<boolean> => {
      if (ids.issueIds.length === 0) return Promise.resolve(false);
      return run(
        busyKey,
        async () => {
          if (ids.approveIds.length > 0) {
            await mutations.approveAssignedItems([...ids.approveIds]);
          }
          await mutations.issueAssignedItems([...ids.issueIds]);
        },
        "issueSuccess",
      );
    },
    [mutations, run],
  );

  /**
   * Resolve a cell's pending request as one review decision: approve
   * `approveIds`, then decline `declineIds` (the partial-grant remainder),
   * under one in-flight guard with a single refetch. Requires `item.approve`
   * (both batch mutations are gated by it). Approve runs first — a
   * mid-sequence failure leaves the remainder pending, visible, and
   * retryable. No-op when both id sets are empty.
   */
  const reviewPendingRecords = useCallback(
    (
      busyKey: string,
      ids: { approveIds: readonly string[]; declineIds: readonly string[] },
    ): Promise<boolean> => {
      if (ids.approveIds.length === 0 && ids.declineIds.length === 0) {
        return Promise.resolve(false);
      }
      const successKey: SuccessKey =
        ids.declineIds.length === 0
          ? "approveSuccess"
          : ids.approveIds.length === 0
            ? "declineSuccess"
            : "reviewSuccess";
      return run(
        busyKey,
        async () => {
          if (ids.approveIds.length > 0) {
            await mutations.approveAssignedItems([...ids.approveIds]);
          }
          if (ids.declineIds.length > 0) {
            await mutations.declineAssignedItems([...ids.declineIds]);
          }
        },
        successKey,
      );
    },
    [mutations, run],
  );

  /**
   * Set one cell's APPROVED quantity to `target`. Increasing REACTIVATES the
   * oldest declined/revoked copies first (`approveAssignedItems` on the same
   * rows — preserving row identity for future per-unit credentials), then
   * assigns any remaining delta as new `APPROVED` copies; decreasing revokes
   * the oldest approved copies. Approved-only — pending/requested are
   * untouched. Backs the popover stepper's debounced save (the debounce
   * coalesces rapid clicks; `run`'s in-flight guard prevents concurrent
   * mutations for the same attendee).
   */
  const setApprovedQuantity = useCallback(
    (
      busyKey: string,
      params: {
        itemId: string;
        eventDateId: string | null;
        /** All approved copy ids (incl. issued) — the current count. */
        approvedIds: readonly string[];
        /** Approved copies that may be revoked (unissued); issued copies are locked. */
        revocableIds?: readonly string[];
        /** Declined/revoked copies (creation order) — reactivation candidates. */
        reactivateIds?: readonly string[];
        target: number;
      },
    ): Promise<boolean> => {
      const plan = planApprovedQuantityChange(
        params.approvedIds,
        params.target,
        params.revocableIds,
        params.reactivateIds,
      );
      if (plan.kind === "noop") return Promise.resolve(true);
      return run(
        busyKey,
        async () => {
          if (plan.kind === "increase") {
            if (plan.reactivateIds.length > 0) {
              await mutations.approveAssignedItems(plan.reactivateIds);
            }
            if (plan.assignQuantity > 0) {
              await mutations.assignItem(attendeeId, {
                itemId: params.itemId,
                quantity: plan.assignQuantity,
                approvalIntent: "APPROVED",
                ...(params.eventDateId
                  ? { eventDateId: params.eventDateId }
                  : {}),
              });
            }
          } else {
            await mutations.revokeAssignedItems(plan.ids);
          }
        },
        "updateSuccess",
      );
    },
    [attendeeId, mutations, run],
  );

  return {
    busyGroupKey,
    saveAllocations,
    removeGroup,
    approveGroup,
    declineGroup,
    revokeGroup,
    approveRecords,
    declineRecords,
    revokeRecords,
    reviewPendingRecords,
    issueRecords,
    undoIssueRecords,
    approveAndIssueRecords,
    setApprovedQuantity,
  };
};
