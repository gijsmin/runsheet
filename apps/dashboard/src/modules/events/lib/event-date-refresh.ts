/**
 * Coalesces a burst of event-date mutations into a single trailing-edge refresh
 * and tracks how many mutations are still settling, so a surface can show a
 * stable "Saving…/Saved" tag. Framework-free; the React hook supplies `refresh`
 * (the network refetch) and `notify` (a re-render trigger) and drives the
 * controller from its mutation callbacks. Per `0025` task 05.
 */
export type EventDatesSaveStatus = "idle" | "saving" | "saved";

export type EventDateRefreshController = {
  /** A mutation has started. */
  beginMutation: () => void;
  /** A mutation settled; a success schedules the coalesced refresh. */
  endMutation: (outcome: "success" | "error") => void;
  /** Clear pending timers without refreshing (unmount / slug change). */
  cancel: () => void;
  /** Current save status for the page/card tag. */
  status: () => EventDatesSaveStatus;
};

type Options = {
  delayMs: number;
  savedVisibleMs: number;
  refresh: () => void;
  notify?: () => void;
};

export const createEventDateRefreshController = ({
  delayMs,
  savedVisibleMs,
  refresh,
  notify,
}: Options): EventDateRefreshController => {
  let pending = 0;
  let refreshQueued = false;
  let sawSuccess = false;
  let sawError = false;
  let phase: EventDatesSaveStatus = "idle";
  let refreshTimer: ReturnType<typeof setTimeout> | null = null;
  let savedTimer: ReturnType<typeof setTimeout> | null = null;

  const clear = (timer: ReturnType<typeof setTimeout> | null) => {
    if (timer) clearTimeout(timer);
  };

  const setPhase = (next: EventDatesSaveStatus) => {
    if (phase === next) return;
    phase = next;
    notify?.();
  };

  const settleIfDone = () => {
    if (pending > 0 || refreshQueued) return;
    if (sawSuccess && !sawError) {
      setPhase("saved");
      clear(savedTimer);
      savedTimer = setTimeout(() => {
        savedTimer = null;
        setPhase("idle");
      }, savedVisibleMs);
    } else {
      setPhase("idle");
    }
  };

  const scheduleRefresh = () => {
    refreshQueued = true;
    clear(refreshTimer);
    refreshTimer = setTimeout(() => {
      refreshTimer = null;
      refreshQueued = false;
      refresh();
      settleIfDone();
    }, delayMs);
  };

  return {
    beginMutation() {
      if (pending === 0) {
        sawSuccess = false;
        sawError = false;
      }
      pending += 1;
      clear(savedTimer);
      savedTimer = null;
      setPhase("saving");
    },
    endMutation(outcome) {
      pending = Math.max(0, pending - 1);
      if (outcome === "success") {
        sawSuccess = true;
        scheduleRefresh();
      } else {
        sawError = true;
      }
      settleIfDone();
    },
    cancel() {
      clear(refreshTimer);
      clear(savedTimer);
      refreshTimer = null;
      savedTimer = null;
      refreshQueued = false;
      pending = 0;
      sawSuccess = false;
      sawError = false;
      setPhase("idle");
    },
    status() {
      return phase;
    },
  };
};
