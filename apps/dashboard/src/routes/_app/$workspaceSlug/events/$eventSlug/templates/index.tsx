import { useTranslation } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { FileTextIcon } from "lucide-react";
import { EventSectionPlaceholder } from "@/modules/events/components/event-section-placeholder";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/templates/",
)({
  staticData: {
    workspaceSection: "events",
  },
  component: EventTemplatesRoute,
});

function EventTemplatesRoute() {
  const t = useTranslation();
  return (
    <EventSectionPlaceholder
      title={t("events.shell.placeholder.templates.title")}
      description={t("events.shell.placeholder.templates.description")}
      icon={FileTextIcon}
    />
  );
}
