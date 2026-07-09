import { useTranslation } from "@runsheet/i18n";
import { ErrorState } from "@runsheet/ui/components/feedback/error-state";
import { PendingState } from "@runsheet/ui/components/feedback/pending-state";
import {
  WorkspaceMain,
  WorkspacePaneBody,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Button } from "@runsheet/ui/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@runsheet/ui/components/ui/tabs";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useOrder } from "@/modules/orders/api/use-order";
import { OrderActivityTab } from "@/modules/orders/components/order-activity-tab";
import { OrderAttendeesTab } from "@/modules/orders/components/order-attendees-tab";
import {
  OrderChipsRow,
  OrderStatusBadge,
} from "@/modules/orders/components/order-badges";
import { OrderConfigTab } from "@/modules/orders/components/order-config-tab";
import { OrderItemsTab } from "@/modules/orders/components/order-items-tab";
import { OrderOverviewTab } from "@/modules/orders/components/order-overview-tab";
import { OrderPortalTab } from "@/modules/orders/components/order-portal-tab";
import { OrdersAccessLimited } from "@/modules/orders/components/orders-access-limited";

export const ORDER_DETAIL_TABS = [
  "overview",
  "configuration",
  "attendees",
  "items",
  "portal",
  "activity",
] as const;

export type OrderDetailTab = (typeof ORDER_DETAIL_TABS)[number];

/**
 * Order detail container (spec 0032 §UI Notes): header with code + status +
 * derived chips, and the six tabs. The active tab is URL-driven via the
 * `?tab=` search param owned by the route.
 */
export const OrderDetailPage = ({
  orderId,
  tab,
  onTabChange,
}: {
  orderId: string;
  tab: OrderDetailTab;
  onTabChange: (tab: OrderDetailTab) => void;
}) => {
  const t = useTranslation();
  const { event } = useActiveEvent();
  const permissions = event.permissions;
  const canView = permissions.includes("order.view");

  const { order, fetching, error, refetch } = useOrder({
    orderId,
    pause: !canView,
  });

  if (!canView) return <OrdersAccessLimited />;

  const tabLabel: Record<OrderDetailTab, string> = {
    overview: t("orders.detail.tabs.overview"),
    configuration: t("orders.detail.tabs.configuration"),
    attendees: t("orders.detail.tabs.attendees"),
    items: t("orders.detail.tabs.items"),
    portal: t("orders.detail.tabs.portal"),
    activity: t("orders.detail.tabs.activity"),
  };

  return (
    <WorkspaceRoot>
      <WorkspaceMain pane="main" className="flex-1">
        <WorkspacePaneTopbar
          showSidebarTrigger
          sidebarTriggerLabel={t("shell.topbar.openSidebar")}
          breadcrumbs={[
            { label: t("orders.list.title") },
            { label: order?.displayCode ?? t("orders.detail.tabs.overview") },
          ]}
        />
        <WorkspacePaneBody className="overflow-y-auto">
          {fetching && !order ? (
            <PendingState />
          ) : error ? (
            <div className="p-6">
              <ErrorState
                title={t("orders.detail.errorTitle")}
                description={error.message}
                actions={
                  <Button type="button" variant="outline" onClick={refetch}>
                    {t("orders.detail.retry")}
                  </Button>
                }
              />
            </div>
          ) : !order ? (
            <div className="grid place-items-center p-8 text-sm text-text-2">
              {t("orders.detail.notFound")}
            </div>
          ) : (
            <div className="flex flex-col gap-4 p-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-mono font-semibold text-foreground text-lg">
                  {order.displayCode}
                </h1>
                <span className="text-sm text-text-2">
                  {order.partner.name}
                </span>
                <OrderStatusBadge status={order.status} />
                <OrderChipsRow
                  badges={order.badges}
                  pendingTotal={order.pendingCounts.total}
                />
              </div>

              <Tabs
                value={tab}
                onValueChange={(value) => onTabChange(value as OrderDetailTab)}
                className="gap-0"
              >
                <TabsList
                  variant="line"
                  className="flex h-auto w-full justify-start gap-0.5 overflow-x-auto rounded-none border-border-2 border-b p-0"
                >
                  {ORDER_DETAIL_TABS.map((entry) => (
                    <TabsTrigger
                      key={entry}
                      value={entry}
                      className="h-auto flex-none rounded-t-md px-3 py-2 font-medium text-text-3 text-xs data-active:text-foreground"
                    >
                      {tabLabel[entry]}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              {tab === "overview" ? (
                <OrderOverviewTab order={order} onChanged={refetch} />
              ) : tab === "configuration" ? (
                <OrderConfigTab order={order} onChanged={refetch} />
              ) : tab === "attendees" ? (
                <OrderAttendeesTab order={order} onChanged={refetch} />
              ) : tab === "items" ? (
                <OrderItemsTab order={order} onChanged={refetch} />
              ) : tab === "portal" ? (
                <OrderPortalTab order={order} onChanged={refetch} />
              ) : (
                <OrderActivityTab orderId={order.id} />
              )}
            </div>
          )}
        </WorkspacePaneBody>
      </WorkspaceMain>
    </WorkspaceRoot>
  );
};
