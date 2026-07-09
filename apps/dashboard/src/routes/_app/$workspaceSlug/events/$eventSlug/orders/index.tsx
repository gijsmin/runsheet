import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { OrdersListPage } from "@/modules/orders/components/orders-list-page";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/orders/",
)({
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("orders.list.title"),
      surface: "workspace",
    },
  },
  component: OrdersListPage,
});
