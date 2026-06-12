import { cn } from "@runsheet/ui/lib/utils";
import { ActivityAttendeeBadge } from "@/modules/activity/components/activity-row/activity-attendee-badge";
import { ActivityDetailList } from "@/modules/activity/components/activity-row/activity-detail-list";
import { ActivityEventBadge } from "@/modules/activity/components/activity-row/activity-event-badge";
import { ActivityIconBadge } from "@/modules/activity/components/activity-row/activity-icon-badge";
import { ActivityTitle } from "@/modules/activity/components/activity-row/activity-title";
import type { ActorOption } from "@/modules/activity/components/activity-row/types";
import {
  type ActivityFormatContext,
  type ActivityRowForDisplay,
  formatActivityRow,
} from "@/modules/activity/lib/activity-feed";
import type { ActivityDensity } from "@/modules/activity/lib/activity-model";
import {
  activityDensityClasses,
  activityDensityHidesContext,
  formatActivityTimestamp,
} from "@/modules/activity/lib/activity-row-display";

export type { ActorOption } from "@/modules/activity/components/activity-row/types";

export const ActivityRow = ({
  actorOptionsById,
  compactTimestamp,
  density = "default",
  formatContext,
  hideAttendeeBadge,
  hideEventBadge,
  row,
  workspaceSlug,
}: {
  actorOptionsById: ReadonlyMap<string, ActorOption>;
  compactTimestamp: boolean;
  /** Render density (size/spacing). Defaults to the full workspace layout. */
  density?: ActivityDensity;
  formatContext: ActivityFormatContext;
  /**
   * Hides the per-row attendee chip when the feed is already scoped to one
   * attendee. Defaults from `density` (scoped/compact hide it); pass `false` to
   * force the chip on.
   */
  hideAttendeeBadge?: boolean | undefined;
  /** Hides the per-row event chip when the feed is already scoped to one event. */
  hideEventBadge?: boolean | undefined;
  row: ActivityRowForDisplay;
  workspaceSlug: string;
}) => {
  const formatted = formatActivityRow(row, formatContext);
  const actor = row.actorUserId
    ? actorOptionsById.get(row.actorUserId)
    : undefined;
  const d = activityDensityClasses(density);
  const time = formatActivityTimestamp(row.createdAt, compactTimestamp);
  const ariaLabel = `${formatted.summary} ${formatted.actorLabel ?? ""} ${time}`;

  if (density === "compact") {
    return (
      <article
        aria-label={ariaLabel}
        className={cn("border-border-1 border-b last:border-b-0", d.row)}
      >
        <ActivityIconBadge
          icon={formatted.icon}
          tone={formatted.tone}
          density={density}
        />
        <div className="min-w-0">
          <div className="flex min-w-0 items-baseline gap-2">
            <div className="min-w-0 flex-1">
              <ActivityTitle title={formatted.title} density={density} />
            </div>
            <time
              className="shrink-0 font-mono text-or text-text-3 tabular-nums"
              dateTime={row.createdAt}
            >
              {time}
            </time>
          </div>
          {formatted.actorLabel ? (
            <p className="mt-0.5 min-w-0 truncate text-or text-text-3">
              {formatted.actorLabel}
            </p>
          ) : null}
        </div>
      </article>
    );
  }

  const hideAttendee =
    hideAttendeeBadge ?? activityDensityHidesContext(density);
  const hideEvent = hideEventBadge ?? activityDensityHidesContext(density);

  return (
    <article
      aria-label={ariaLabel}
      className={cn("border-border-1 border-b last:border-b-0", d.row)}
    >
      <ActivityIconBadge
        icon={formatted.icon}
        tone={formatted.tone}
        density={density}
      />
      <div className="min-w-0">
        <ActivityTitle title={formatted.title} density={density} />
        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xxs text-text-3">
          <ActivityDetailList
            actor={actor}
            actorLabel={formatted.actorLabel}
            details={formatted.details}
            workspaceSlug={workspaceSlug}
          />
          {!hideAttendee && row.targetAttendee ? (
            <ActivityAttendeeBadge
              attendee={row.targetAttendee}
              eventSlug={row.event?.slug}
              workspaceSlug={workspaceSlug}
            />
          ) : null}
          {!hideEvent && row.event ? (
            <ActivityEventBadge
              event={row.event}
              workspaceSlug={workspaceSlug}
            />
          ) : null}
          <time
            className="font-mono text-or tabular-nums md:hidden"
            dateTime={row.createdAt}
          >
            {time}
          </time>
        </div>
      </div>
      <time
        className="hidden whitespace-nowrap font-mono text-or text-text-3 tabular-nums md:block"
        dateTime={row.createdAt}
      >
        {time}
      </time>
    </article>
  );
};
