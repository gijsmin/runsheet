/**
 * Positioning backend — Layer C (node/HTMLElement/virtual anchors). Uses the
 * light `@floating-ui/react-dom` only: positioning concerns exclusively — no
 * interaction hooks, no `FloatingFocusManager`, no dismissal. Callers own
 * dismissal/escape and pass a stable, already-resolved `reference` (from
 * `anchors.ts`) so the floating element doesn't churn.
 *
 * Text/link surfaces use Tiptap's own BubbleMenu — not this hook.
 */
import {
  autoUpdate,
  flip,
  offset,
  shift,
  size,
  useFloating,
} from "@floating-ui/react-dom";
import { useMemo } from "react";
import type { FloatingReference } from "./anchors";
import type { EditorBubblePlacement } from "./types";

export type UseFloatingNodeBubbleParams = {
  /** Whether the bubble is shown (gates Floating UI's positioning work). */
  open: boolean;
  /** Resolved Floating-UI reference (HTMLElement or virtual element), or null. */
  reference: FloatingReference | null;
  /** Placement; node surfaces sit above (top-start) by default. */
  placement?: EditorBubblePlacement;
};

/** Minimum height the bubble keeps before its own body scrolls. */
const MIN_BUBBLE_HEIGHT = 160;

export const useFloatingNodeBubble = ({
  open,
  reference,
  placement = "top-start",
}: UseFloatingNodeBubbleParams) => {
  const middleware = useMemo(
    () => [
      offset(8),
      flip({ padding: 8 }),
      shift({ padding: 8 }),
      size({
        padding: 8,
        apply: ({ availableHeight, elements }) => {
          elements.floating.style.maxHeight = `${Math.max(
            MIN_BUBBLE_HEIGHT,
            Math.round(availableHeight),
          )}px`;
        },
      }),
    ],
    [],
  );

  const { refs, floatingStyles } = useFloating({
    open,
    strategy: "fixed",
    placement,
    middleware,
    whileElementsMounted: autoUpdate,
    elements: { reference },
  });

  return { setFloating: refs.setFloating, floatingStyles };
};
