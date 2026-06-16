import { cn } from "@runsheet/ui/lib/utils";
import type {
  AllocationStatusBreakdown,
  AllocationTone,
} from "@/modules/attendees/lib/item-assignment/allocation-status";
import { toStatusSegments } from "@/modules/attendees/lib/item-assignment/allocation-status";

/**
 * Status tone → solid fill utility. Literal class names (not interpolated) so
 * Tailwind's scanner keeps them. approved = green, pending = amber, requested =
 * blue (the `status-blue` token added for this surface).
 */
export const TONE_BG: Record<AllocationTone, string> = {
  approved: "bg-status-green",
  pending: "bg-status-yellow",
  requested: "bg-status-blue",
};

/**
 * Proportional segmented status bar shared by the cell underline (`underline`)
 * and the cell popover (`bar`). Segments are ordered approved → pending →
 * requested and weighted by count; an empty breakdown renders nothing (the
 * zero cell stays underline-free). Decorative — the numbers carry the meaning.
 */
export const AllocationStatusBar = ({
  breakdown,
  variant,
  className,
}: {
  breakdown: AllocationStatusBreakdown;
  variant: "underline" | "bar";
  className?: string | undefined;
}) => {
  const segments = toStatusSegments(breakdown);
  if (segments.length === 0) return null;
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex overflow-hidden rounded-full",
        variant === "underline" ? "h-[3px] w-6 gap-px" : "h-1.5 w-full gap-0.5",
        className,
      )}
    >
      {segments.map((segment) => (
        <span
          key={segment.tone}
          className={cn("h-full", TONE_BG[segment.tone])}
          style={{ flexGrow: segment.weight }}
        />
      ))}
    </div>
  );
};
