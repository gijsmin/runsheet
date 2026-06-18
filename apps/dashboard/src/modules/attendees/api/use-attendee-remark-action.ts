import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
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
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);

  // One runner for all three mutations: guard concurrent submits, toast the
  // matched success/error copy, and always refetch (the mutation returns the
  // updated attendee, but the detail/activity queries refresh together).
  const run = useCallback(
    async (
      action: () => Promise<unknown>,
      successKey: TranslationKey,
      errorKey: TranslationKey,
    ): Promise<boolean> => {
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusy(true);
      try {
        await action();
        toast.success(t(successKey));
        return true;
      } catch {
        toast.error(t(errorKey));
        return false;
      } finally {
        busyRef.current = false;
        setBusy(false);
        refetch();
      }
    },
    [refetch, t],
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

  return { busy, createRemark, updateRemark, deleteRemark };
};
