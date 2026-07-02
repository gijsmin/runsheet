import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { useCallback } from "react";
import { useGuardedAction } from "@/lib/use-guarded-action";
import { useAttendeeRemarkMutations } from "@/modules/attendees/api/use-attendee-remark-mutations";

/**
 * Create / update / delete remark actions for the detail-page Remarks tab
 * (composer + per-card edit/delete). Each runs one toast + refetch per call and
 * shares a single busy flag; a ref guard blocks concurrent submits. Every action
 * resolves `true` on success so the composer clears its draft and a card leaves
 * edit mode only when the change persisted.
 */
export const useAttendeeRemarkAction = ({
  attendeeId,
  refetch,
}: {
  attendeeId: string;
  refetch: () => void;
}) => {
  const t = useTranslation();
  const mutations = useAttendeeRemarkMutations();
  const { busyKey, run: runGuarded } = useGuardedAction({ refetch });

  // Always refetch even though the mutation returns the updated attendee, so the
  // detail and activity queries refresh together.
  const run = useCallback(
    (
      action: () => Promise<unknown>,
      successKey: TranslationKey,
      errorKey: TranslationKey,
    ): Promise<boolean> =>
      runGuarded("remark", action, t(successKey), () => t(errorKey)),
    [runGuarded, t],
  );

  const createRemark = useCallback(
    (body: string): Promise<boolean> =>
      run(
        () => mutations.createAttendeeRemark(attendeeId, { body }),
        "attendees.remarks.addSuccess",
        "attendees.remarks.addError",
      ),
    [attendeeId, mutations, run],
  );

  const updateRemark = useCallback(
    (remarkId: string, body: string): Promise<boolean> =>
      run(
        () => mutations.updateAttendeeRemark(remarkId, { body }),
        "attendees.remarks.updateSuccess",
        "attendees.remarks.updateError",
      ),
    [mutations, run],
  );

  const deleteRemark = useCallback(
    (remarkId: string): Promise<boolean> =>
      run(
        () => mutations.deleteAttendeeRemark(remarkId),
        "attendees.remarks.deleteSuccess",
        "attendees.remarks.deleteError",
      ),
    [mutations, run],
  );

  return { busy: busyKey !== null, createRemark, updateRemark, deleteRemark };
};
