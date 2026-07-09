import { translate } from "@runsheet/i18n";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import {
  ORDER_DETAIL_TABS,
  OrderDetailPage,
  type OrderDetailTab,
} from "@/modules/orders/components/order-detail-page";

type OrderDetailSearch = { tab: OrderDetailTab };

const DEFAULT_SEARCH: OrderDetailSearch = { tab: "overview" };

const parseTab = (value: unknown): OrderDetailTab =>
  typeof value === "string" &&
  (ORDER_DETAIL_TABS as readonly string[]).includes(value)
    ? (value as OrderDetailTab)
    : "overview";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/orders/$orderId",
)({
  validateSearch: (search: Record<string, unknown>): OrderDetailSearch => ({
    tab: parseTab(search.tab),
  }),
  search: {
    middlewares: [
      stripSearchParams<OrderDetailSearch, OrderDetailSearch>(DEFAULT_SEARCH),
    ],
  },
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("orders.list.title"),
      surface: "workspace",
    },
  },
  component: OrderDetailRoute,
});

function OrderDetailRoute() {
  const { orderId } = Route.useParams();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <OrderDetailPage
      orderId={orderId}
      tab={tab}
      onTabChange={(nextTab) => {
        void navigate({ search: { tab: nextTab }, replace: true });
      }}
    />
  );
}
