import { useTranslation } from "@runsheet/i18n";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import type { EditSubmit } from "@/modules/attendees/components/assigned-items/assigned-item-edit-form";
import {
  type AssignSpec,
  type AssignmentIntent,
  computeAssignmentDelta,
} from "@/modules/attendees/lib/assigned-items-orchestration";
import type { AssignedItemGroupRow } from "@/modules/attendees/lib/assigned-items-types";

/**
 * Turns the assigned-items UI intents (assign drafts, edit a grouped row,
 * remove a group) into the in-scope `assignItem` / `removeAssignedItem`
 * mutations. Each intent is one user operation: the calls run sequentially,
 * the attendee is refetched on success, and on any failure we surface an error
 * and refetch to restore the source of truth (no misleading optimistic state).
 *
 * `AssignSpec.status` and the delta's `toApprove` are intentionally ignored
 * here — production has no approve mutation, so new copies are created via
 * `assignItem` (server marks them approved). The approval branches stay covered
 * by the orchestration unit tests for when spec 0032 lands.
 */
export const useAssignedItemsActions = ({
  attendeeId,
  approvalEnabled,
  mutations,
  onChanged,
}: {
  attendeeId: string;
  approvalEnabled: boolean;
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
      successKey: "assignManySuccess" | "updateSuccess" | "removeSuccess",
    ) => {
      setBusy(true);
      try {
        await operation();
        toast.success(t(`attendees.items.${successKey}`));
      } catch {
        toast.error(t("attendees.items.updateError"));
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
          eventDateId: row.eventDate?.id ?? null,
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

  return { busy, assign, editAssignment, removeGroup };
};
