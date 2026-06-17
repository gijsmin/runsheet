import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { ActivityTimeline } from "@/modules/activity/components/activity-timeline";
import { groupActivityByPeriod } from "@/modules/activity/lib/activity-grouping";
import type { AttendeeDetailHistoryPaging } from "./attendee-detail-actions";
import { BlockHeader, Surface } from "./attendee-detail-page-blocks";
import type { AttendeeDetailData } from "./attendee-detail-view-model";

/** The attendee feed is already scoped, so actor→member links are unused. */
const EMPTY_ACTOR_OPTIONS = new Map();

export const AttendeeDetailHistoryPanel = ({
  data,
  historyPaging,
  workspaceSlug,
}: {
  data: AttendeeDetailData;
  historyPaging?: AttendeeDetailHistoryPaging | undefined;
  workspaceSlug: string;
}) => {
  const t = useTranslation();
  return (
    <div className="mt-6">
      {data.history.length === 0 ? (
        <section>
          <BlockHeader title={t("attendees.detail.page.historyTitle")} />
          <Surface>
            <div className="px-3.5 py-6 text-center text-text-3 text-xs">
              {t("attendees.detail.page.historyEmpty")}
            </div>
          </Surface>
        </section>
      ) : (
        <section>
          <BlockHeader title={t("attendees.detail.page.historyTitle")} />
          {/* Same date-grouped activity feed as the Workspace Activity page, at
            the `scoped` density: smaller rows for a feed already scoped to this
            attendee/event (the density default hides the redundant per-row
            attendee + event chips). */}
          <ActivityTimeline
            groups={groupActivityByPeriod(data.history, new Date())}
            actorOptionsById={EMPTY_ACTOR_OPTIONS}
            formatContext={{}}
            workspaceSlug={workspaceSlug}
            density="scoped"
          />
          {historyPaging?.hasNextPage ? (
            <div className="mt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={historyPaging.loadingMore}
                onClick={historyPaging.onLoadMore}
              >
                {historyPaging.loadingMore
                  ? t("attendees.detail.page.loadingMore")
                  : t("attendees.activity.loadMore")}
              </Button>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
};
