import { translate, useTranslation } from "@runsheet/i18n";
import { PendingState } from "@runsheet/ui/components/feedback/pending-state";
import { createFileRoute, Outlet, useRouter } from "@tanstack/react-router";
import { RouteErrorState } from "@/components/routing/route-error-state";
import { RouteNotFoundState } from "@/components/routing/route-not-found-state";
import { useRouteShell } from "@/components/shell/route-shell/provider";
import {
  readEventShellData,
  readWorkspaceShellData,
} from "@/components/shell/route-shell/resolver";
import type {
  RouteShellCrumb,
  RouteShellResolverContext,
} from "@/components/shell/route-shell/types";
import { extractAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  loadEventBySlug,
  useEventBySlugQuery,
} from "@/modules/events/api/use-event-by-slug-query";
import { EventArchivedBanner } from "@/modules/events/components/event-archived-banner";
import { EventProvider } from "@/modules/events/context/event-context";
import { isTransportAppError } from "@/modules/events/lib/event-slug-route";

export const Route = createFileRoute("/_app/$workspaceSlug/events/$eventSlug")({
  loader: ({ params }) =>
    loadEventBySlug({
      workspaceSlug: params.workspaceSlug,
      eventSlug: params.eventSlug,
    }),
  pendingComponent: () => <PendingState />,
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: eventTitle,
      breadcrumbs: eventBreadcrumbs,
      // Event routes render the event-scoped sidebar instead of the workspace one.
      sidebar: "event",
    },
  },
  component: WorkspaceEventShellRoute,
});

function WorkspaceEventShellRoute() {
  const t = useTranslation();
  const router = useRouter();
  const { routeShell } = useRouteShell();
  const { eventSlug, workspaceSlug } = Route.useParams();

  const [{ data, error, fetching }] = useEventBySlugQuery({
    workspaceSlug,
    eventSlug,
  });

  if (fetching && !data) {
    return <PendingState />;
  }

  const appError = extractAppError(error);
  if (appError && isTransportAppError(appError.code)) {
    return (
      <RouteErrorState
        message={t(getSafeAppErrorMessageKey(appError))}
        onRetry={() => {
          void router.invalidate();
        }}
      />
    );
  }

  const event = data?.eventBySlug;
  if (!event) {
    return <RouteNotFoundState />;
  }

  return (
    <EventProvider event={event} workspaceSlug={workspaceSlug}>
      {routeShell.surface === "workspace" ||
      routeShell.surface === "fullscreen" ? (
        // `workspace`/`fullscreen` surfaces own their entire layout; the padded
        // content column + archived banner are only for the `default` surface.
        <Outlet />
      ) : (
        <div className="flex flex-1 flex-col gap-5">
          {event.status === "ARCHIVED" ? <EventArchivedBanner /> : null}
          <Outlet />
        </div>
      )}
    </EventProvider>
  );
}

function eventTitle(context: RouteShellResolverContext): string {
  return readEventShellData(context).name;
}

function eventBreadcrumbs(context: RouteShellResolverContext) {
  const workspace = readWorkspaceShellData(context);
  const event = readEventShellData(context);
  const eventsCrumb: RouteShellCrumb = workspace.slug
    ? {
        label: translate("shell.breadcrumbs.events"),
        to: "/$workspaceSlug/events",
        params: { workspaceSlug: workspace.slug },
      }
    : { label: translate("shell.breadcrumbs.events") };

  return [eventsCrumb, { label: event.name }];
}
