import { useTranslation } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useActiveEvent } from "@/modules/events/context/event-context";

export const Route = createFileRoute("/_app/$workspaceSlug/events/$eventSlug/")(
  {
    staticData: {
      workspaceSection: "events",
    },
    component: WorkspaceEventOverviewRoute,
  },
);

function WorkspaceEventOverviewRoute() {
  const t = useTranslation();
  const { event } = useActiveEvent();

  return (
    <section className="rounded-lg border border-border bg-background p-6">
      <h2 className="text-base font-semibold text-foreground">
        {t("events.shell.overview.title")}
      </h2>
      <p className="mt-2 text-sm leading-body text-text-2">
        {t("events.shell.overview.description", { name: event.name })}
      </p>
    </section>
  );
}
