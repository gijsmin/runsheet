import type { Variants } from "motion/react";

/** Detail-pane reveal — the closed (`initial`/`exit`) state. The pane animates
 *  its `width` plus opacity so the sibling `flex-1` main pane resizes in lockstep
 *  as the detail opens/closes — the two panes move together rather than the list
 *  snapping to its narrow width first. The detail content keeps a fixed width and
 *  is clipped (`overflow-hidden`) during the reveal, so it never squishes.
 *
 *  The open (`animate`) state is supplied inline by `WorkspaceSide` as a concrete
 *  measured pixel width — never `"auto"`: animating from `"auto"` leaves
 *  `AnimatePresence` unable to complete the exit, so the pane never unmounts. */
export const paneRevealVariants: Variants = {
  initial: { width: 0, opacity: 0 },
  exit: { width: 0, opacity: 0 },
};
