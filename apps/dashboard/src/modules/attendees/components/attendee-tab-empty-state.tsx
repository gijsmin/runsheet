import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@runsheet/ui/components/ui/empty";
import type { ReactNode } from "react";

/**
 * Calm centered empty state for the attendee drawer tabs (design `EmptyState`
 * NoNotes/NoActivity variants) and access-limited bodies. Copy + icon + optional
 * action are props; the host tab owns gating so the action only renders when
 * allowed. Overview sections (assigned items, related) use the lighter
 * single-line {@link AttendeeSectionEmpty} instead.
 */
export const AttendeeTabEmptyState = ({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) => (
  <Empty className="rounded-[10px] border border-border-2 border-dashed bg-surface-2 px-5 py-9">
    <EmptyHeader>
      <EmptyMedia variant="icon">{icon}</EmptyMedia>
      <EmptyTitle className="text-sm uppercase tracking-[0.18em]">
        {title}
      </EmptyTitle>
      <EmptyDescription className="max-w-[17rem]">
        {description}
      </EmptyDescription>
    </EmptyHeader>
    {action}
  </Empty>
);
