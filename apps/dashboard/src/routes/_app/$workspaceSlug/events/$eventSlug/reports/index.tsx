import { useTranslation } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { ChartColumnIcon } from "lucide-react";
import { EventSectionPlaceholder } from "@/modules/events/components/event-section-placeholder";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/reports/",
)({
  staticData: {
    workspaceSection: "events",
  },
  component: EventReportsRoute,
});

function EventReportsRoute() {
  const t = useTranslation();
  return (
    <EventSectionPlaceholder
      title={t("events.shell.placeholder.reports.title")}
      description={t("events.shell.placeholder.reports.description")}
      icon={ChartColumnIcon}
    />
  );
}
