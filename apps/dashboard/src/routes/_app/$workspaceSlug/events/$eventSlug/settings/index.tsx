import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { EventGeneralSettingsPage } from "@/modules/events/components/event-general-settings-page";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/settings/",
)({
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("events.settings.general.title"),
    },
  },
  component: EventGeneralSettingsPage,
});
