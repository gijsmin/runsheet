import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import { ActivityIcon } from "lucide-react";
import { DrawerSection } from "@/components/drawer/drawer-section";
import type { AttendeeActivityNode } from "@/modules/attendees/api/use-attendee-activity";
import { AttendeeTabEmptyState } from "@/modules/attendees/components/attendee-tab-empty-state";
import { ActivityTimeline } from "@/modules/workspaces/activity/components/activity-timeline";
import { groupActivityByPeriod } from "@/modules/workspaces/activity/lib/activity-grouping";

export type AttendeeActivityTabProps = {
  workspaceSlug: string;
  rows: readonly AttendeeActivityNode[];
  fetching: boolean;
  loadingMore: boolean;
  error: unknown;
  hasNextPage: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
};

const EMPTY_ACTOR_OPTIONS = new Map();

/**
 * Activity tab body (spec 0029 §UI Notes; design `EmptyState` NoActivity).
 * Renders the attendee's `attendeeActivity` feed via the shared dashboard
 * activity display (`ActivityRow` + the extended `activity-format` helpers so
 * `attendee.*`/`assigned_item.*` rows read meaningfully). Gating (both
 * `event.activity.view` and `attendee.activity.view`) is owned by the container;
 * the backend stays authoritative.
 */
export const AttendeeActivityTab = ({
  workspaceSlug,
  rows,
  fetching,
  loadingMore,
  error,
  hasNextPage,
  onLoadMore,
  onRetry,
}: AttendeeActivityTabProps) => {
  const t = useTranslation();

  if (fetching && rows.length === 0) {
    return (
      <WorkspacePaneBody>
        <DrawerSection title={t("attendees.activity.sectionTitle")}>
          <div
            className="space-y-2.5 rounded-[8px] border border-border-1 bg-surface p-3"
            role="status"
            aria-label={t("attendees.activity.loading")}
          >
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-5/6" />
          </div>
        </DrawerSection>
      </WorkspacePaneBody>
    );
  }

  if (error && rows.length === 0) {
    return (
      <WorkspacePaneBody>
        <DrawerSection title={t("attendees.activity.sectionTitle")}>
          <AlertMessage tone="error" title={t("attendees.activity.errorTitle")}>
            {t("attendees.activity.errorDescription")}
          </AlertMessage>
          <div className="mt-3">
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              {t("attendees.activity.retry")}
            </Button>
          </div>
        </DrawerSection>
      </WorkspacePaneBody>
    );
  }

  if (rows.length === 0) {
    return (
      <WorkspacePaneBody>
        <DrawerSection title={t("attendees.activity.sectionTitle")}>
          <AttendeeTabEmptyState
            icon={<ActivityIcon aria-hidden="true" />}
            title={t("attendees.activity.emptyTitle")}
            description={t("attendees.activity.emptyDescription")}
          />
        </DrawerSection>
      </WorkspacePaneBody>
    );
  }

  return (
    <WorkspacePaneBody>
      <DrawerSection title={t("attendees.activity.sectionTitle")}>
        {/* Same date-grouped timeline component + styling as the workspace /
            member activity feeds (shared `ActivityTimeline` + period grouping). */}
        <ActivityTimeline
          groups={groupActivityByPeriod(rows, new Date())}
          actorOptionsById={EMPTY_ACTOR_OPTIONS}
          formatContext={{}}
          workspaceSlug={workspaceSlug}
          // This feed is already scoped to one event/attendee, so the per-row
          // event + attendee chips would just repeat the same context everywhere.
          hideEventBadge
          hideAttendeeBadge
        />
        {hasNextPage ? (
          <div className="pt-3 pb-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loadingMore}
              onClick={onLoadMore}
            >
              {t("attendees.activity.loadMore")}
            </Button>
          </div>
        ) : null}
      </DrawerSection>
    </WorkspacePaneBody>
  );
};
