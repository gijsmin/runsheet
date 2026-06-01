import { useTranslation } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { NotebookPenIcon } from "lucide-react";
import { EventSectionPlaceholder } from "@/modules/events/components/event-section-placeholder";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/briefings/",
)({
  staticData: {
    workspaceSection: "events",
  },
  component: EventBriefingsRoute,
});

function EventBriefingsRoute() {
  const t = useTranslation();
  return (
    <EventSectionPlaceholder
      title={t("events.shell.placeholder.briefings.title")}
      description={t("events.shell.placeholder.briefings.description")}
      icon={NotebookPenIcon}
    />
  );
}
