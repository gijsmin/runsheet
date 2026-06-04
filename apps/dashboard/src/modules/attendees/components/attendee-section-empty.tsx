import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";

/**
 * Minimal empty state for attendee Overview sections (assigned items, related
 * attendees): a solid white-filled box with the muted label on the left and an
 * optional action node on the right (e.g. "+ Assign item"). Calmer and less
 * dominant than a full icon + title card, matching the settings-card pattern.
 */
export const AttendeeSectionEmpty = ({
  label,
  action,
  className,
}: {
  label: string;
  /** Right-aligned action (e.g. an add button or dialog trigger). */
  action?: ReactNode | undefined;
  className?: string | undefined;
}) => (
  <div
    className={cn(
      "flex min-h-14 items-center justify-between gap-3 rounded-[10px] border border-border-2 bg-surface px-4 py-3 text-[13px]",
      className,
    )}
  >
    <span className="min-w-0 truncate text-text-3">{label}</span>
    {action}
  </div>
);
