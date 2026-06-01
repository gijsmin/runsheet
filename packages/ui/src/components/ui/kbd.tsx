import type * as React from "react";
import { cn } from "../../lib/utils";

/**
 * Tiny monospace keyboard-shortcut hint (v2.5 §5/§6 — the `C` next to "Create").
 *
 * Uses JetBrains Mono per v2.5 §5 (kbd lives in the mono use-list). Use
 * sparingly: only attach to actions ops staff repeat (approve, issue,
 * check-in, create). Decorative key hints on non-repeated actions are noise.
 */
function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "pointer-events-none inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[4px] border border-border-2 bg-surface px-1 font-mono text-or text-text-3 tabular-nums select-none [&_svg:not([class*='size-'])]:size-3",
        className,
      )}
      {...props}
    />
  );
}

/** Groups multiple Kbd hints inline (e.g., `⇧ ⌘ K`). */
function KbdGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <kbd
      data-slot="kbd-group"
      className={cn("inline-flex items-center gap-1", className)}
      {...props}
    />
  );
}

export { Kbd, KbdGroup };
