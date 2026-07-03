import { GripVerticalIcon } from "lucide-react";
import type * as React from "react";
import { cn } from "../../lib/utils";

/**
 * Grip affordance for a reorderable row. Presentational only — attach a drag
 * engine's listeners/attributes (e.g. `@dnd-kit` sortable props) and an
 * `aria-label` at the call site. Renders a grab cursor and brand focus ring.
 */
export const DragHandle = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"button"> & {
  ref?: React.Ref<HTMLButtonElement>;
}) => (
  <button
    ref={ref}
    type="button"
    className={cn(
      "flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40",
      className,
    )}
    {...props}
  >
    <GripVerticalIcon className="size-4" aria-hidden="true" />
  </button>
);

/**
 * Vertical container for reorderable rows. Presentational shell: it owns the
 * row rhythm, not the drag engine — wire `@dnd-kit` (or any sortable engine) at
 * the call site and feed each row's `dragging` state to {@link ReorderableItem}.
 */
export const ReorderableList = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"ul"> & {
  ref?: React.Ref<HTMLUListElement>;
}) => (
  <ul ref={ref} className={cn("flex flex-col gap-1.5", className)} {...props} />
);

interface ReorderableItemProps extends React.ComponentPropsWithoutRef<"li"> {
  /** Picked-up state. Emphasizes the border + surface (no shadow per v2.5 §12). */
  dragging?: boolean | undefined;
}

/** A single reorderable row; compose a {@link DragHandle} plus row content. */
export const ReorderableItem = ({
  dragging = false,
  className,
  ref,
  ...props
}: ReorderableItemProps & { ref?: React.Ref<HTMLLIElement> }) => (
  <li
    ref={ref}
    className={cn(
      "flex items-center gap-2.5 rounded-lg border px-3 py-2.5 transition-colors",
      dragging
        ? "border-border-3 bg-surface-2"
        : "border-border bg-surface hover:bg-hover",
      className,
    )}
    {...props}
  />
);
