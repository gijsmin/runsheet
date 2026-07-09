import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { ActivityLoadMoreButton } from "@/modules/activity/components/activity-load-more-button";
import { ActivityTimeline } from "@/modules/activity/components/activity-timeline";
import { groupActivityByPeriod } from "@/modules/activity/lib/activity-grouping";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useOrderActivity } from "@/modules/orders/api/use-order-activity";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

/** The order feed is already scoped, so actor→member links are unused. */
const EMPTY_ACTOR_OPTIONS = new Map();

/**
 * Order Activity tab (spec 0032), gated on `order.activity.view`. Rides the
 * workspace feed filtered to order activity types + this order's targetId —
 * see `use-order-activity.ts` for the missing order-scoped query gap.
 */
export const OrderActivityTab = ({ orderId }: { orderId: string }) => {
  const t = useTranslation();
  const workspace = useActiveWorkspace();
  const { event, workspaceSlug } = useActiveEvent();
  const canViewActivity = event.permissions.includes("order.activity.view");

  const { rows, error, fetching, loadingMore, hasNextPage, loadMore } =
    useOrderActivity({
      workspaceId: workspace.id,
      orderId,
      pause: !canViewActivity,
    });

  if (!canViewActivity) {
    return (
      <AlertMessage tone="warning" size="sm">
        {t("orders.activity.accessLimited")}
      </AlertMessage>
    );
  }
  if (fetching && rows.length === 0) {
    return (
      <div className="grid place-items-center p-8">
        <Spinner />
      </div>
    );
  }
  if (error) {
    return (
      <AlertMessage tone="error" size="sm">
        {t("orders.activity.errorTitle")}{" "}
        {error instanceof Error ? error.message : null}{" "}
        {t("orders.activity.workspaceFeedNote")}
      </AlertMessage>
    );
  }
  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface-2 p-4 text-text-3 text-xs">
        {t("orders.activity.empty")}
      </p>
    );
  }

  return (
    <div>
      <ActivityTimeline
        groups={groupActivityByPeriod(rows, new Date())}
        actorOptionsById={EMPTY_ACTOR_OPTIONS}
        formatContext={{}}
        workspaceSlug={workspaceSlug}
        density="scoped"
      />
      {hasNextPage ? (
        <div className="mt-3">
          <ActivityLoadMoreButton
            loading={loadingMore}
            label={t("orders.activity.loadMore")}
            loadingLabel={t("orders.activity.loadingMore")}
            size="sm"
            onLoadMore={loadMore}
          />
        </div>
      ) : null}
    </div>
  );
};
