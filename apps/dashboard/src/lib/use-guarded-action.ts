import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

/**
 * Shared runner for detail-page mutation-action hooks: a single in-flight ref
 * guard, one success/error toast per call, and a refetch after every call
 * (success or failure). `busyKey` names the triggering control while a call is
 * in flight so row/group-scoped UIs can disable just that control; hooks with a
 * single action pass a constant key and expose `busyKey !== null` as a boolean.
 * Resolves `true` only when the operation persisted, so callers can gate
 * clearing drafts / leaving edit mode on it.
 */
export const useGuardedAction = ({ refetch }: { refetch: () => void }) => {
  const busyRef = useRef(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const run = useCallback(
    async (
      key: string,
      operation: () => Promise<unknown>,
      successMessage: string,
      errorMessage: (error: unknown) => string,
    ): Promise<boolean> => {
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusyKey(key);
      try {
        await operation();
        toast.success(successMessage);
        return true;
      } catch (error) {
        toast.error(errorMessage(error));
        return false;
      } finally {
        busyRef.current = false;
        setBusyKey(null);
        refetch();
      }
    },
    [refetch],
  );

  return { busyKey, run };
};
