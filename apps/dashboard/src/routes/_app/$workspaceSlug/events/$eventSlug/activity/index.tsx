import { useTranslation } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { ActivityIcon } from "lucide-react";
import { EventSectionPlaceholder } from "@/modules/events/components/event-section-placeholder";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/activity/",
)({
  staticData: {
    workspaceSection: "events",
  },
  component: EventActivityRoute,
});

function EventActivityRoute() {
  const t = useTranslation();
  return (
    <EventSectionPlaceholder
      title={t("events.shell.placeholder.activity.title")}
      description={t("events.shell.placeholder.activity.description")}
      icon={ActivityIcon}
    />
  );
}
