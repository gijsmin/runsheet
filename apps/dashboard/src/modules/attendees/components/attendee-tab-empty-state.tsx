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
 * NoNotes/NoActivity/NoAssignedItems variants). Copy + icon + optional action
 * are props; the host tab owns gating so the action only renders when allowed.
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
  <Empty className="rounded-[10px] border border-dashed border-border-2 bg-surface-2 px-5 py-9">
    <EmptyHeader>
      <EmptyMedia variant="icon">{icon}</EmptyMedia>
      <EmptyTitle className="text-sm tracking-[0.18em] uppercase">
        {title}
      </EmptyTitle>
      <EmptyDescription className="max-w-[17rem]">
        {description}
      </EmptyDescription>
    </EmptyHeader>
    {action}
  </Empty>
);
