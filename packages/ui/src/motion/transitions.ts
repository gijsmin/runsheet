import type { Transition } from "motion/react";

/** Standard workspace detail-pane reveal duration. */
export const PANE_REVEAL_DURATION_MS = 200;

/** Workspace detail-pane reveal enter/exit timing. The pane animates its `width`
 *  (and opacity) so the sibling list pane resizes in lockstep over this duration. */
export const paneRevealTransition: Transition = {
  duration: PANE_REVEAL_DURATION_MS / 1000,
  ease: [0.4, 0, 0.2, 1],
};
