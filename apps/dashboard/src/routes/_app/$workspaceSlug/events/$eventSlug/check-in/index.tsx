import { useTranslation } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { ScanLineIcon } from "lucide-react";
import { EventSectionPlaceholder } from "@/modules/events/components/event-section-placeholder";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/check-in/",
)({
  staticData: {
    workspaceSection: "events",
  },
  component: EventCheckInRoute,
});

function EventCheckInRoute() {
  const t = useTranslation();
  return (
    <EventSectionPlaceholder
      title={t("events.shell.placeholder.checkIn.title")}
      description={t("events.shell.placeholder.checkIn.description")}
      icon={ScanLineIcon}
    />
  );
}
