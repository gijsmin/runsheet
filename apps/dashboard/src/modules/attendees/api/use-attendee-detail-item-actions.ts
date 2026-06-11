import { useTranslation } from "@runsheet/i18n";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import { mapAssignedItemMutationErrorKey } from "@/modules/attendees/lib/assigned-items-errors";
import { approvalIntentForStatus } from "@/modules/attendees/lib/assigned-items-orchestration";
import {
  eligibleIdsForGroupAction,
  planGroupQuantityChange,
} from "@/modules/attendees/lib/attendee-detail-item-edit";
import type { AssignedItem } from "@/modules/attendees/lib/attendee-detail-items";

type SuccessKey =
  | "updateSuccess"
  | "removeSuccess"
  | "approveSuccess"
  | "declineSuccess"
  | "revokeSuccess";

/**
 * Thin attendee-detail adapter that turns grouped-row quick edits into the real
 * `assignItem` / `removeAssignedItem` / batch-status mutations. Each user action
 * is one operation: the calls run sequentially, the attendee detail query is
 * refetched afterwards (success or failure — the mutations don't return the
 * assignedItems collection), and a single in-flight guard prevents duplicate or
 * concurrent submissions. No optimistic state: the row reflects server truth
 * only after the refetch. Quantity/eligibility planning lives in the pure
 * `attendee-detail-item-edit` helpers; this hook holds no UI.
 */
export const useAttendeeDetailItemActions = ({
  attendeeId,
  canApprove,
  refetch,
}: {
  /** Canonical attendee UUID (assign target). */
  attendeeId: string;
  /** `item.approve` — lets quantity increases on approved groups add approved copies. */
  canApprove: boolean;
  /** Refetch the attendee detail query (network-only) after a mutation batch. */
  refetch: () => void;
}) => {
  const t = useTranslation();
  const mutations = useAssignedItemMutations();
  const busyRef = useRef(false);
  const [busyGroupKey, setBusyGroupKey] = useState<string | null>(null);

  const run = useCallback(
    async (
      groupKey: string,
      operation: () => Promise<void>,
      successKey: SuccessKey,
    ): Promise<boolean> => {
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusyGroupKey(groupKey);
      try {
        await operation();
        toast.success(t(`attendees.items.${successKey}`));
        return true;
      } catch (error) {
        toast.error(t(mapAssignedItemMutationErrorKey(error)));
        return false;
      } finally {
        busyRef.current = false;
        setBusyGroupKey(null);
        refetch();
      }
    },
    [refetch, t],
  );

  const setQuantity = useCallback(
    (group: AssignedItem, nextCount: number): Promise<boolean> =>
      run(
        group.id,
        async () => {
          const delta = planGroupQuantityChange(group, nextCount, {
            canApprove,
          });
          for (const removal of delta.toRemove) {
            await mutations.removeAssignedItem(removal.id);
          }
          for (const spec of delta.toAssign) {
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
    (group: AssignedItem): Promise<boolean> =>
      run(
        group.id,
        async () => {
          for (const record of group.records) {
            await mutations.removeAssignedItem(record.id);
          }
        },
        "removeSuccess",
      ),
    [mutations, run],
  );

  const statusAction = useCallback(
    (
      group: AssignedItem,
      action: "approve" | "decline" | "revoke",
      mutate: (ids: string[]) => Promise<unknown>,
      successKey: SuccessKey,
    ): Promise<boolean> => {
      const ids = eligibleIdsForGroupAction(group, action);
      if (ids.length === 0) return Promise.resolve(false);
      return run(
        group.id,
        async () => {
          await mutate(ids);
        },
        successKey,
      );
    },
    [run],
  );

  const approveGroup = useCallback(
    (group: AssignedItem) =>
      statusAction(
        group,
        "approve",
        mutations.approveAssignedItems,
        "approveSuccess",
      ),
    [mutations, statusAction],
  );

  const declineGroup = useCallback(
    (group: AssignedItem) =>
      statusAction(
        group,
        "decline",
        mutations.declineAssignedItems,
        "declineSuccess",
      ),
    [mutations, statusAction],
  );

  const revokeGroup = useCallback(
    (group: AssignedItem) =>
      statusAction(
        group,
        "revoke",
        mutations.revokeAssignedItems,
        "revokeSuccess",
      ),
    [mutations, statusAction],
  );

  return {
    busyGroupKey,
    setQuantity,
    removeGroup,
    approveGroup,
    declineGroup,
    revokeGroup,
  };
};
