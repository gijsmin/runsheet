import { useTranslation } from "@runsheet/i18n";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import type { EditSubmit } from "@/modules/attendees/components/assigned-items/assigned-item-edit-form";
import {
  type AssignedItemApprovalAction,
  eligibleCopyIdsForAction,
} from "@/modules/attendees/lib/assigned-items-approval";
import { mapAssignedItemMutationErrorKey } from "@/modules/attendees/lib/assigned-items-errors";
import { canReduceVariantQuantity } from "@/modules/attendees/lib/assigned-items-grouping";
import {
  type AssignmentIntent,
  type AssignSpec,
  approvalIntentForStatus,
  computeAssignmentDelta,
} from "@/modules/attendees/lib/assigned-items-orchestration";
import {
  planAllocationSave,
  removableCopyIds,
} from "@/modules/attendees/lib/assigned-items-presentation";
import type {
  AssignedItemGroupRow,
  AssignedItemVariant,
} from "@/modules/attendees/lib/assigned-items-types";

type SuccessKey =
  | "assignManySuccess"
  | "updateSuccess"
  | "removeSuccess"
  | "approveSuccess"
  | "declineSuccess"
  | "revokeSuccess"
  | "restoreSuccess";

/**
 * Turns the assigned-items UI intents (assign drafts, edit a grouped row,
 * remove a group) into the in-scope `assignItem` / `removeAssignedItem`
 * mutations. Each intent is one user operation: the calls run sequentially,
 * the attendee is refetched on success, and on any failure we surface an error
 * and refetch to restore the source of truth (no misleading optimistic state).
 *
 * New copies carry their final status in one `assignItem` call: `AssignSpec.status`
 * maps to the mutation's `approvalIntent` (PENDING → PENDING_REVIEW, APPROVED →
 * APPROVED), so an "approve new" never creates pending rows and then approves
 * them. The delta's `toApprove` (existing pending copies) stays inert in this
 * phase — lifecycle transitions on *pre-existing* copies go through the dedicated
 * `approve/decline/revoke/restore` batch mutations below, each gated by
 * `item.approve` on the backend.
 */
export const useAssignedItemsActions = ({
  attendeeId,
  approvalEnabled,
  canApproveAssignments,
  mutations,
  onChanged,
}: {
  attendeeId: string;
  approvalEnabled: boolean;
  canApproveAssignments: boolean;
  mutations: ReturnType<typeof useAssignedItemMutations>;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const [busy, setBusy] = useState(false);

  const runAssign = useCallback(
    async (specs: readonly AssignSpec[]) => {
      for (const spec of specs) {
        await mutations.assignItem(attendeeId, {
          itemId: spec.itemId,
          quantity: spec.quantity,
          approvalIntent: approvalIntentForStatus(spec.status),
          ...(spec.eventDateId ? { eventDateId: spec.eventDateId } : {}),
        });
      }
    },
    [attendeeId, mutations],
  );

  const runRemove = useCallback(
    async (ids: readonly string[]) => {
      for (const id of ids) {
        await mutations.removeAssignedItem(id);
      }
    },
    [mutations],
  );

  const run = useCallback(
    async (
      operation: () => Promise<void>,
      successKey: SuccessKey,
    ): Promise<boolean> => {
      setBusy(true);
      try {
        await operation();
        toast.success(t(`attendees.items.${successKey}`));
        return true;
      } catch (error) {
        toast.error(t(mapAssignedItemMutationErrorKey(error)));
        return false;
      } finally {
        setBusy(false);
        onChanged();
      }
    },
    [onChanged, t],
  );

  const assign = useCallback(
    (specs: AssignSpec[]) => {
      void run(() => runAssign(specs), "assignManySuccess");
    },
    [run, runAssign],
  );

  const editAssignment = useCallback(
    (
      row: AssignedItemGroupRow,
      submit: EditSubmit,
      intent: AssignmentIntent,
    ) => {
      const delta = computeAssignmentDelta({
        current: {
          itemId: row.item.id,
          eventDateId:
            row.contexts.length === 1
              ? (row.contexts[0]?.contextId ?? null)
              : null,
          copies: row.copies,
        },
        desired: {
          itemId: submit.itemId,
          eventDateId: submit.eventDateId,
          quantity: submit.quantity,
        },
        intent,
        approvalEnabled,
      });
      void run(async () => {
        await runRemove(delta.toRemove.map((removal) => removal.id));
        await runAssign(delta.toAssign);
      }, "updateSuccess");
    },
    [approvalEnabled, run, runAssign, runRemove],
  );

  const removeGroup = useCallback(
    (row: AssignedItemGroupRow) => {
      void run(
        () => runRemove(row.copies.map((copy) => copy.id)),
        "removeSuccess",
      );
    },
    [run, runRemove],
  );

  /**
   * Persists the inline allocation editor's per-date quantities as one
   * operation: each changed date is turned into add/remove specs via
   * {@link planAllocationSave} (real `assignItem` / `removeAssignedItem`).
   * Resolves `true` on success so the editor can collapse only when saved.
   */
  const saveAllocationQuantities = useCallback(
    (
      row: AssignedItemGroupRow,
      desiredByContextKey: ReadonlyMap<string, number>,
    ): Promise<boolean> => {
      const plan = planAllocationSave(row, desiredByContextKey, {
        approvalEnabled,
      });
      if (plan.toAssign.length === 0 && plan.toRemove.length === 0) {
        return Promise.resolve(true);
      }
      return run(async () => {
        await runRemove(plan.toRemove.map((removal) => removal.id));
        await runAssign(plan.toAssign);
      }, "updateSuccess");
    },
    [approvalEnabled, run, runAssign, runRemove],
  );

  /**
   * Removes every removable (unissued) copy in a group — backs both the
   * editor's "Remove all" and the row menu's "Remove unissued". Issued copies
   * are protected (none exist in production).
   */
  const removeAllRemovable = useCallback(
    (row: AssignedItemGroupRow): Promise<boolean> => {
      const ids = removableCopyIds(row);
      if (ids.length === 0) return Promise.resolve(true);
      return run(() => runRemove(ids), "removeSuccess");
    },
    [run, runRemove],
  );

  /**
   * Runs one batch status transition for a grouped row. Only the eligible copy
   * ids are sent, as a single mutation; if none are eligible it is a no-op
   * (the row action is hidden in that case anyway).
   */
  const runStatusAction = useCallback(
    (
      row: AssignedItemGroupRow,
      action: AssignedItemApprovalAction,
      mutate: (ids: string[]) => Promise<unknown>,
      successKey: SuccessKey,
    ) => {
      const ids = eligibleCopyIdsForAction(row.copies, action);
      if (ids.length === 0) return;
      void run(async () => {
        await mutate(ids);
      }, successKey);
    },
    [run],
  );

  const updateVariantQuantity = useCallback(
    async (
      row: AssignedItemGroupRow,
      variant: AssignedItemVariant,
      quantity: number,
    ) => {
      try {
        if (quantity > variant.quantity) {
          const added = quantity - variant.quantity;
          const status =
            variant.status === "APPROVED" && canApproveAssignments
              ? "APPROVED"
              : variant.status === "PENDING"
                ? "PENDING"
                : "PENDING";
          await runAssign([
            {
              itemId: row.item.id,
              eventDateId: variant.contextId,
              quantity: added,
              status,
            },
          ]);
        } else if (quantity < variant.quantity) {
          const reduction = canReduceVariantQuantity(variant, quantity);
          if (!reduction.ok) {
            throw new Error(reduction.message);
          }
          await runRemove(reduction.removableRecordIds);
        }
        onChanged();
      } catch (error) {
        onChanged();
        if (error instanceof Error && error.message.startsWith("Cannot ")) {
          throw error;
        }
        throw new Error(t(mapAssignedItemMutationErrorKey(error)));
      }
    },
    [canApproveAssignments, onChanged, runAssign, runRemove, t],
  );

  const runVariantStatusAction = useCallback(
    (
      variant: AssignedItemVariant,
      action: AssignedItemApprovalAction,
      mutate: (ids: string[]) => Promise<unknown>,
      successKey: SuccessKey,
    ) => {
      const ids = eligibleCopyIdsForAction(variant.records, action);
      if (ids.length === 0) return;
      void run(async () => {
        await mutate(ids);
      }, successKey);
    },
    [run],
  );

  const approveGroup = useCallback(
    (row: AssignedItemGroupRow) =>
      runStatusAction(
        row,
        "approve",
        mutations.approveAssignedItems,
        "approveSuccess",
      ),
    [runStatusAction, mutations],
  );

  const declineGroup = useCallback(
    (row: AssignedItemGroupRow) =>
      runStatusAction(
        row,
        "decline",
        mutations.declineAssignedItems,
        "declineSuccess",
      ),
    [runStatusAction, mutations],
  );

  const revokeGroup = useCallback(
    (row: AssignedItemGroupRow) =>
      runStatusAction(
        row,
        "revoke",
        mutations.revokeAssignedItems,
        "revokeSuccess",
      ),
    [runStatusAction, mutations],
  );

  const restoreGroup = useCallback(
    (row: AssignedItemGroupRow) =>
      runStatusAction(
        row,
        "restore",
        mutations.restoreAssignedItems,
        "restoreSuccess",
      ),
    [runStatusAction, mutations],
  );

  const approveVariant = useCallback(
    (variant: AssignedItemVariant) => {
      void runVariantStatusAction(
        variant,
        "approve",
        mutations.approveAssignedItems,
        "approveSuccess",
      );
    },
    [runVariantStatusAction, mutations],
  );

  const declineVariant = useCallback(
    (variant: AssignedItemVariant) => {
      void runVariantStatusAction(
        variant,
        "decline",
        mutations.declineAssignedItems,
        "declineSuccess",
      );
    },
    [runVariantStatusAction, mutations],
  );

  const revokeVariant = useCallback(
    (variant: AssignedItemVariant) => {
      void runVariantStatusAction(
        variant,
        "revoke",
        mutations.revokeAssignedItems,
        "revokeSuccess",
      );
    },
    [runVariantStatusAction, mutations],
  );

  return {
    busy,
    assign,
    editAssignment,
    removeGroup,
    saveAllocationQuantities,
    removeAllRemovable,
    approveGroup,
    declineGroup,
    revokeGroup,
    restoreGroup,
    updateVariantQuantity,
    approveVariant,
    declineVariant,
    revokeVariant,
  };
};
