import { cn } from "@runsheet/ui/lib/utils";
import { PencilIcon } from "lucide-react";
import type { CSSProperties, ReactNode, Ref } from "react";

/**
 * Read-state affordance for an inline-editable field: a borderless button that
 * looks like plain text, truncates, and reveals editability on hover/focus.
 * Click enters edit mode (`onClick` is the hook's `beginEdit`). Callers add
 * size/padding/color and—when the field highlights itself rather than its
 * row—a `hover:bg-hover` via `className`. Optionally shows a trailing pencil.
 */
export const InlineEditTrigger = ({
  ref,
  ariaLabel,
  onClick,
  className,
  style,
  children,
  pencil = false,
  disabled = false,
  truncate = true,
}: {
  ref?: Ref<HTMLButtonElement>;
  ariaLabel: string;
  onClick: () => void;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  children: ReactNode;
  /** Reveal a pencil icon on hover/focus (omit when the row carries the cue). */
  pencil?: boolean;
  disabled?: boolean | undefined;
  truncate?: boolean | undefined;
}) => (
  <button
    ref={ref}
    type="button"
    aria-label={ariaLabel}
    disabled={disabled}
    onClick={onClick}
    style={style}
    className={cn(
      "group/inline-edit flex min-w-0 items-center gap-1.5 rounded-md text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-soft disabled:pointer-events-none disabled:opacity-60",
      className,
    )}
  >
    <span className={cn("min-w-0", truncate ? "truncate" : "break-words")}>
      {children}
    </span>
    {pencil ? (
      <PencilIcon
        className="size-3 shrink-0 text-text-3 opacity-0 transition-opacity group-hover/inline-edit:opacity-100 group-focus-visible/inline-edit:opacity-100"
        aria-hidden="true"
      />
    ) : null}
  </button>
);
