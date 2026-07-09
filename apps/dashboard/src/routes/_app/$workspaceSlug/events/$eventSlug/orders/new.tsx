import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { OrderCreatePage } from "@/modules/orders/components/order-create-page";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/orders/new",
)({
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("orders.create.title"),
      surface: "workspace",
    },
  },
  component: OrderCreatePage,
});
