import { ActivityAttendeeBadge } from "@/modules/workspaces/activity/components/activity-row/activity-attendee-badge";
import { ActivityDetailList } from "@/modules/workspaces/activity/components/activity-row/activity-detail-list";
import { ActivityEventBadge } from "@/modules/workspaces/activity/components/activity-row/activity-event-badge";
import { ActivityIconBadge } from "@/modules/workspaces/activity/components/activity-row/activity-icon-badge";
import { ActivityTitle } from "@/modules/workspaces/activity/components/activity-row/activity-title";
import type { ActorOption } from "@/modules/workspaces/activity/components/activity-row/types";
import {
  type ActivityFormatContext,
  type ActivityRowForDisplay,
  formatActivityRow,
} from "@/modules/workspaces/activity/lib/activity-feed";
import { formatActivityTimestamp } from "@/modules/workspaces/activity/lib/activity-row-display";

export type { ActorOption } from "@/modules/workspaces/activity/components/activity-row/types";

export const ActivityRow = ({
  actorOptionsById,
  compactTimestamp,
  formatContext,
  hideAttendeeBadge = false,
  hideEventBadge = false,
  row,
  workspaceSlug,
}: {
  actorOptionsById: ReadonlyMap<string, ActorOption>;
  compactTimestamp: boolean;
  formatContext: ActivityFormatContext;
  /** Hides the per-row attendee chip when the feed is already scoped to one attendee. */
  hideAttendeeBadge?: boolean;
  /** Hides the per-row event chip when the feed is already scoped to one event. */
  hideEventBadge?: boolean;
  row: ActivityRowForDisplay;
  workspaceSlug: string;
}) => {
  const formatted = formatActivityRow(row, formatContext);
  const actor = row.actorUserId
    ? actorOptionsById.get(row.actorUserId)
    : undefined;

  return (
    <article
      aria-label={`${formatted.summary} ${formatted.actorLabel ?? ""} ${formatActivityTimestamp(row.createdAt, compactTimestamp)}`}
      className="grid grid-cols-[30px_minmax(0,1fr)] gap-2.5 border-border-1 border-b px-4 py-3 last:border-b-0 md:grid-cols-[30px_minmax(0,1fr)_auto]"
    >
      <ActivityIconBadge icon={formatted.icon} tone={formatted.tone} />
      <div className="min-w-0">
        <ActivityTitle title={formatted.title} />
        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xxs text-text-3">
          <ActivityDetailList
            actor={actor}
            actorLabel={formatted.actorLabel}
            details={formatted.details}
            workspaceSlug={workspaceSlug}
          />
          {!hideAttendeeBadge && row.targetAttendee ? (
            <ActivityAttendeeBadge
              attendee={row.targetAttendee}
              eventSlug={row.event?.slug}
              workspaceSlug={workspaceSlug}
            />
          ) : null}
          {!hideEventBadge && row.event ? (
            <ActivityEventBadge
              event={row.event}
              workspaceSlug={workspaceSlug}
            />
          ) : null}
          <time
            className="font-mono text-or tabular-nums md:hidden"
            dateTime={row.createdAt}
          >
            {formatActivityTimestamp(row.createdAt, compactTimestamp)}
          </time>
        </div>
      </div>
      <time
        className="hidden whitespace-nowrap font-mono text-or text-text-3 tabular-nums md:block"
        dateTime={row.createdAt}
      >
        {formatActivityTimestamp(row.createdAt, compactTimestamp)}
      </time>
    </article>
  );
};
