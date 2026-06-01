import { useTranslation } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { ShoppingCartIcon } from "lucide-react";
import { EventSectionPlaceholder } from "@/modules/events/components/event-section-placeholder";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/orders/",
)({
  staticData: {
    workspaceSection: "events",
  },
  component: EventOrdersRoute,
});

function EventOrdersRoute() {
  const t = useTranslation();
  return (
    <EventSectionPlaceholder
      title={t("events.shell.placeholder.orders.title")}
      description={t("events.shell.placeholder.orders.description")}
      icon={ShoppingCartIcon}
    />
  );
}
