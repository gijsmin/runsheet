import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { BriefingAssignmentPage } from "@/modules/templates/components/assignments/briefing-assignment-page";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/templates/assignments",
)({
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("templates.assignments.title"),
      surface: "workspace",
    },
  },
  component: BriefingAssignmentPage,
});
