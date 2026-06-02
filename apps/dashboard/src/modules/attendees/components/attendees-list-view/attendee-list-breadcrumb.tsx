import { ChevronRightIcon } from "lucide-react";

type AttendeeListBreadcrumbProps = {
  eventName: string;
  sectionLabel: string;
  selectedLabel: string;
  count: number;
  compact: boolean;
};

/**
 * List-pane breadcrumb (design A02 `.ptop`): `Attendees > {guestlist} {count}`
 * with chevron separators and a plain muted count. The event name is only shown
 * in the wide standalone list (`screens/list`); it is dropped once the detail
 * pane opens and the list narrows to the 440px queue (`screens/detail`).
 */
export const AttendeeListBreadcrumb = ({
  eventName,
  sectionLabel,
  selectedLabel,
  count,
  compact,
}: AttendeeListBreadcrumbProps) => (
  <nav
    aria-label={sectionLabel}
    className="flex min-w-0 items-center gap-1 text-[13px]"
  >
    {compact ? null : (
      <>
        <span className="min-w-0 max-w-44 shrink truncate text-text-3">
          {eventName}
        </span>
        <ChevronRightIcon
          aria-hidden="true"
          className="size-3.5 shrink-0 text-text-4"
        />
      </>
    )}
    <span className="shrink-0 text-text-2">{sectionLabel}</span>
    <ChevronRightIcon
      aria-hidden="true"
      className="size-3.5 shrink-0 text-text-4"
    />
    <span className="min-w-0 truncate font-medium text-foreground">
      {selectedLabel}
    </span>
    <span className="ml-0.5 shrink-0 text-text-3 tabular-nums">{count}</span>
  </nav>
);
