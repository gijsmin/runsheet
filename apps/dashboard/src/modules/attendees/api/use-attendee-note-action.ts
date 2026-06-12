import { useTranslation } from "@runsheet/i18n";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { useAttendeeRemarkMutations } from "@/modules/attendees/api/use-attendee-remark-mutations";

/**
 * Create-note (remark) action for the detail page Notes tab composer. One
 * toast + refetch per submission; a ref guard blocks concurrent submits.
 * Resolves `true` on success so the composer can clear its draft.
 */
export const useAttendeeNoteAction = ({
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

  const createNote = useCallback(
    async (body: string): Promise<boolean> => {
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusy(true);
      try {
        await mutations.createAttendeeRemark(attendeeId, { body });
        toast.success(t("attendees.remarks.addSuccess"));
        return true;
      } catch {
        toast.error(t("attendees.remarks.addError"));
        return false;
      } finally {
        busyRef.current = false;
        setBusy(false);
        refetch();
      }
    },
    [attendeeId, mutations, refetch, t],
  );

  return { busy, createNote };
};
