import { createFileRoute } from "@tanstack/react-router";
import { EventOverview } from "@/modules/events/components/event-overview";

export const Route = createFileRoute("/_app/$workspaceSlug/events/$eventSlug/")(
  {
    staticData: {
      workspaceSection: "events",
    },
    component: EventOverview,
  },
);
