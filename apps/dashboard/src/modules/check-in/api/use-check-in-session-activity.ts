import { useCallback, useState } from "react";

export type CheckInActivityKind =
  | "checkin"
  | "undo"
  | "issue"
  | "undo-issue"
  | "remark";

export type CheckInActivityEntry = {
  id: string;
  kind: CheckInActivityKind;
  /** Epoch millis; the strip formats the clock time. */
  at: number;
  /** Pre-localized one-line text (the container builds it via i18n at log time). */
  text: string;
};

/**
 * Session-local recent-activity log for the left-pane strip. It records actions
 * performed in this browser session (check-in, undo, issue, undo-issue, remark)
 * so staff can confirm and catch mistakes. It is NOT a persisted event feed —
 * it starts empty on reload. Newest first, capped to `limit`.
 */
export const useCheckInSessionActivity = (limit = 20) => {
  const [entries, setEntries] = useState<CheckInActivityEntry[]>([]);

  const log = useCallback(
    (kind: CheckInActivityKind, text: string) => {
      setEntries((prev) =>
        [
          { id: crypto.randomUUID(), kind, at: Date.now(), text },
          ...prev,
        ].slice(0, limit),
      );
    },
    [limit],
  );

  return { entries, log };
};
