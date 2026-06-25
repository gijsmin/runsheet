/**
 * Shared visual chrome — Layer D (presentation only). The single visual shell
 * for every editor bubble surface, so the desktop Tiptap BubbleMenu and the
 * custom node Floating-UI bubble look identical. No positioning, no editor
 * logic, no anchor lookup, no focus trap. The overlay tokens mirror the current
 * editor popovers (link bubble / block toolbar). A backend positions it by
 * passing `ref` + `style`; `role` defaults to a toolbar.
 */
import { cn } from "@runsheet/ui/lib/utils";
import { forwardRef, type HTMLAttributes } from "react";

export type EditorBubbleChromeProps = {
  /** Accessible name for the surface (required). */
  ariaLabel: string;
} & Omit<HTMLAttributes<HTMLDivElement>, "aria-label">;

export const EditorBubbleChrome = forwardRef<
  HTMLDivElement,
  EditorBubbleChromeProps
>(({ ariaLabel, className, children, ...rest }, ref) => (
  // role defaults to "toolbar" (configurable via a `role` prop through ...rest).
  <div
    ref={ref}
    role="toolbar"
    aria-label={ariaLabel}
    className={cn(
      "overflow-hidden rounded-xl border-[0.5px] border-overlay-border bg-overlay text-popover-foreground shadow-overlay",
      className,
    )}
    {...rest}
  >
    {children}
  </div>
));

EditorBubbleChrome.displayName = "EditorBubbleChrome";
