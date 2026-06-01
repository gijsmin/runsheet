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

const DRAWER_FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

type FocusTrapTarget = "container" | number | null;

export const getDrawerFocusTrapTarget = (args: {
  focusableCount: number;
  currentIndex: number;
  currentInsideTrap: boolean;
  shiftKey: boolean;
}): FocusTrapTarget => {
  if (args.focusableCount === 0) return "container";
  if (!args.currentInsideTrap || args.currentIndex === -1) {
    return args.shiftKey ? args.focusableCount - 1 : 0;
  }
  if (args.shiftKey && args.currentIndex === 0) {
    return args.focusableCount - 1;
  }
  if (!args.shiftKey && args.currentIndex === args.focusableCount - 1) {
    return 0;
  }
  return null;
};

const getVisibleFocusableElements = (container: HTMLElement): HTMLElement[] =>
  Array.from(
    container.querySelectorAll<HTMLElement>(DRAWER_FOCUSABLE_SELECTOR),
  ).filter(
    (element) =>
      element.getAttribute("aria-hidden") !== "true" &&
      (element.offsetParent !== null || element.getClientRects().length > 0),
  );

/**
 * Move focus into the detail pane when it opens or switches attendee, and keep
 * Tab/Shift+Tab inside it while it is open (spec 0029 §UI Notes accessibility).
 * Pairs with `useAttendeeRowFocusReturn`: closing returns focus to the row.
 *
 * Returns a ref to attach to the pane's outer container (must be focusable, e.g.
 * `tabIndex={-1}`).
 */
export const useDrawerOpenFocus = <T extends HTMLElement>(
  /** Changes when the pane should re-take focus (e.g. the attendee id). */
  focusKey: string,
) => {
  const containerRef = useRef<T | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (container.contains(document.activeElement)) return;
    container.focus({ preventScroll: true });
  }, [focusKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || event.defaultPrevented) return;

      const focusable = getVisibleFocusableElements(container);
      const active = document.activeElement;
      const currentIndex =
        active instanceof HTMLElement ? focusable.indexOf(active) : -1;
      const target = getDrawerFocusTrapTarget({
        focusableCount: focusable.length,
        currentIndex,
        currentInsideTrap:
          active instanceof HTMLElement && container.contains(active),
        shiftKey: event.shiftKey,
      });

      if (target === null) return;
      event.preventDefault();
      if (target === "container") {
        container.focus({ preventScroll: true });
        return;
      }
      focusable[target]?.focus({ preventScroll: true });
    };

    container.addEventListener("keydown", onKeyDown);
    return () => container.removeEventListener("keydown", onKeyDown);
  }, []);

  return containerRef;
};
