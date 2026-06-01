import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { useMemo } from "react";
import { usePartnerActivity } from "@/modules/partners/api/use-partner-activity";
import { buildPartnerActivityActorOptions } from "@/modules/partners/lib/partner-drawer-display";
import { ActivityTimeline } from "@/modules/workspaces/activity/components/activity-timeline";
import {
  type ActivityFormatContext,
  groupActivityByPeriod,
} from "@/modules/workspaces/activity/lib/activity-feed";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

export const PartnerActivityTab = ({
  workspace,
  partnerId,
}: {
  workspace: ActiveWorkspace;
  partnerId: string;
}) => {
  const t = useTranslation();
  const activity = usePartnerActivity({ partnerId });
  const groups = groupActivityByPeriod(activity.rows, new Date());
  const actorOptionsById = useMemo(
    () => buildPartnerActivityActorOptions(activity.rows),
    [activity.rows],
  );
  const formatContext = useMemo<ActivityFormatContext>(
    () => ({ actors: Array.from(actorOptionsById.values()) }),
    [actorOptionsById],
  );

  if (activity.error) {
    return (
      <div className="px-5 pt-4">
        <AlertMessage title={t("partners.drawer.errorTitle")}>
          {t("partners.errors.unknown")}
        </AlertMessage>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-2"
          onClick={activity.refetch}
        >
          {t("partners.list.retry")}
        </Button>
      </div>
    );
  }

  if (activity.fetching && activity.rows.length === 0) {
    return (
      <div className="px-5 py-4 text-sm text-text-3">{t("common.loading")}</div>
    );
  }

  if (!activity.fetching && activity.rows.length === 0) {
    return (
      <div className="px-5 py-8 text-center">
        <div className="font-medium text-sm">
          {t("partners.drawer.activityEmptyTitle")}
        </div>
        <p className="mt-1 text-sm text-text-3">
          {t("partners.drawer.activityEmptyDescription")}
        </p>
      </div>
    );
  }

  return (
    <div className="px-5 py-4">
      <ActivityTimeline
        actorOptionsById={actorOptionsById}
        formatContext={formatContext}
        groups={groups}
        workspaceSlug={workspace.slug}
      />
      {activity.hasNextPage ? (
        <div className="flex justify-center pt-3">
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={activity.loadingMore}
            onClick={activity.loadMore}
          >
            {activity.loadingMore
              ? t("common.loading")
              : t("partners.drawer.activityLoadMore")}
          </Button>
        </div>
      ) : null}
    </div>
  );
};
