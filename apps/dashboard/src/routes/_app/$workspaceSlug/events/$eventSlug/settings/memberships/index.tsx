import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { EventMembershipsPage } from "@/modules/events/components/event-memberships-page";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/settings/memberships/",
)({
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("events.settings.memberships.title"),
    },
  },
  component: EventMembershipsPage,
});
