import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { ActivityCompactList } from "@/modules/activity/components/activity-compact-list";
import {
  hasMoreHistory,
  latestHistory,
} from "@/modules/attendees/lib/attendee-detail-overview";
import { BlockHeader, SecLink, Surface } from "../attendee-detail-page-blocks";
import type { AttendeeDetailData } from "../attendee-detail-view-model";

export const LatestHistorySection = ({
  data,
  historyTotal,
  onViewAllHistory,
  workspaceSlug,
  className,
}: {
  data: AttendeeDetailData;
  /** Server total (drives the "view full history" threshold). */
  historyTotal: number;
  onViewAllHistory: () => void;
  workspaceSlug: string;
  className?: string;
}) => {
  const t = useTranslation();
  const entries = latestHistory(data.history);
  if (entries.length === 0) return null;

  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader title={t("attendees.detail.page.latestHistoryTitle")} />
      <Surface>
        {/* Same shared activity rows as the History tab / Workspace Activity,
            at the `compact` density: card-sized rows with an actor-only second
            line. The feed is already scoped to one attendee/event, so the
            per-row attendee + event chips are hidden by the density default. */}
        <ActivityCompactList
          rows={entries}
          workspaceSlug={workspaceSlug}
          density="compact"
        />
        {hasMoreHistory(historyTotal) ? (
          <SecLink onClick={onViewAllHistory}>
            {t("attendees.detail.page.viewFullHistory")}
          </SecLink>
        ) : null}
      </Surface>
    </section>
  );
};
