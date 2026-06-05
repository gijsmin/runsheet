import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@runsheet/ui/components/ui/empty";
import type { ReactNode } from "react";

/**
 * Calm centered empty state for the attendee drawer tabs (design
 * `docs/designs/attendees/notes/list-empty.png`) and access-limited bodies:
 * a muted rounded icon tile, a sentence-case title, a muted description, and an
 * optional action. Copy + icon + action are props; the host tab owns gating so
 * the action only renders when allowed. Overview sections (assigned items,
 * related) use the lighter single-line {@link AttendeeSectionEmpty} instead.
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
      <EmptyMedia variant="icon" className="[&_svg]:size-5!">
        {icon}
      </EmptyMedia>
      <EmptyTitle className="text-base">{title}</EmptyTitle>
      <EmptyDescription className="max-w-[19rem]">
        {description}
      </EmptyDescription>
    </EmptyHeader>
    {action ? <EmptyContent>{action}</EmptyContent> : null}
  </Empty>
);
