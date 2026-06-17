import { useEffect, useRef } from "react";

/** `data-*` attribute the list row carries so focus can return to it on close. */
export const ATTENDEE_ROW_FOCUS_ATTR = "data-attendee-row-id";

/**
 * Focus-return for the attendee detail pane (spec 0029 §UI Notes accessibility).
 * Opening a row moves focus into the pane, Tab/Shift+Tab stay inside the pane
 * while it is open, and closing returns focus to the triggering row.
 *
 * This hook tracks the active-drawer transition and, on close (active → inactive),
 * refocuses the list row that opened it (matched by `ATTENDEE_ROW_FOCUS_ATTR`).
 * Focus only moves when the close was keyboard-/programmatically-driven and the
 * row is still present; a pointer user who clicked elsewhere is left alone.
 */
export const useAttendeeRowFocusReturn = (args: {
  detailActive: boolean;
  /** The display id whose row opened the drawer (or null on the list). */
  activeDisplayId: string | null;
}): void => {
  const { detailActive, activeDisplayId } = args;
  const wasActiveRef = useRef(false);
  const lastOpenedIdRef = useRef<string | null>(null);

  // Remember which row opened the drawer while it is active (effect, not render,
  // so a concurrent re-render never mutates the ref twice).
  useEffect(() => {
    if (detailActive && activeDisplayId) {
      lastOpenedIdRef.current = activeDisplayId;
    }
  }, [detailActive, activeDisplayId]);

  useEffect(() => {
    const closed = wasActiveRef.current && !detailActive;
    wasActiveRef.current = detailActive;
    if (!closed) return;

    const rowId = lastOpenedIdRef.current;
    lastOpenedIdRef.current = null;
    if (!rowId) return;

    // Only steal focus back if focus is not already on a deliberate target
    // (e.g. the user tabbed/clicked into the toolbar). Returning focus to the
    // body/detached node is the close-button or Escape case we want to recover.
    const active = document.activeElement;
    const focusInList =
      active instanceof HTMLElement &&
      active.closest(`[${ATTENDEE_ROW_FOCUS_ATTR}]`) !== null;
    if (focusInList) return;
    const onInteractive =
      active instanceof HTMLElement &&
      active !== document.body &&
      active.matches("a, button, input, select, textarea, [tabindex]");
    if (onInteractive) return;

    const row = document.querySelector<HTMLElement>(
      `[${ATTENDEE_ROW_FOCUS_ATTR}="${CSS.escape(rowId)}"]`,
    );
    row?.focus();
  }, [detailActive]);
};
