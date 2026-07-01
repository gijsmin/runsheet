import {
  autoUpdate,
  FloatingFocusManager,
  FloatingPortal,
  flip,
  offset,
  type Placement,
  shift,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from "@floating-ui/react";
import { type ReactNode, useEffect } from "react";

/** An element or a virtual rect to anchor the floating layer to. */
export type FloatingAnchor =
  | HTMLElement
  | { getBoundingClientRect: () => DOMRect }
  | null;

const FLOATING_MIDDLEWARE = [
  offset(8),
  flip({ padding: 8 }),
  shift({ padding: 8 }),
];

export const FLOATING_PANEL_CLASS =
  "overflow-hidden rounded-md border border-border-1 bg-popover text-popover-foreground shadow-md";

export const FLOATING_PICKER_PANEL_CLASS = `w-72 ${FLOATING_PANEL_CLASS}`;

/**
 * Shared Floating-UI anchored layer for the rich-text editor's selection
 * popovers (image toolbar, variable selector, link editor). Anchors to an
 * element or a virtual rect, repositions on scroll/resize (`autoUpdate`), and
 * flips/shifts to stay in view. When `onOpenChange` is provided it also
 * dismisses on outside-press / Escape. Rendered in a portal so it escapes the
 * editor's `overflow` without clipping.
 *
 * For selection-driven UI (the image toolbar) omit `onOpenChange` and drive
 * `open` from the node's `selected` state — the editor owns dismissal. For
 * click-to-open popovers (variable / link) pass `onOpenChange` so outside-press
 * and Escape close them, and set `trapFocus` when the panel holds inputs.
 */
export const FloatingPopover = ({
  anchor,
  open,
  label,
  onOpenChange,
  placement = "top",
  role = "dialog",
  trapFocus = false,
  children,
}: {
  anchor: FloatingAnchor;
  open: boolean;
  label?: string | undefined;
  onOpenChange?: (open: boolean) => void;
  placement?: Placement;
  role?: "dialog" | "menu" | "listbox";
  trapFocus?: boolean;
  children: ReactNode;
}) => {
  const { refs, floatingStyles, context } = useFloating({
    open,
    placement,
    middleware: FLOATING_MIDDLEWARE,
    whileElementsMounted: autoUpdate,
    // Spread conditionally: under exactOptionalPropertyTypes an explicit
    // `onOpenChange: undefined` is rejected (the prop must be omitted instead).
    ...(onOpenChange ? { onOpenChange } : {}),
  });

  useEffect(() => {
    refs.setReference(anchor ?? null);
  }, [anchor, refs]);

  const dismiss = useDismiss(context, { enabled: Boolean(onOpenChange) });
  const roleInteraction = useRole(context, { role });
  const { getFloatingProps } = useInteractions([dismiss, roleInteraction]);

  if (!open || !anchor) return null;

  const layer = (
    <div
      ref={refs.setFloating}
      style={floatingStyles}
      className="z-50"
      {...getFloatingProps(label ? { "aria-label": label } : undefined)}
    >
      {children}
    </div>
  );

  return (
    <FloatingPortal>
      {trapFocus ? (
        <FloatingFocusManager context={context} modal={false}>
          {layer}
        </FloatingFocusManager>
      ) : (
        layer
      )}
    </FloatingPortal>
  );
};
