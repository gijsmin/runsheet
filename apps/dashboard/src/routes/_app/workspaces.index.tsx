import { createFileRoute } from "@tanstack/react-router";
import { readStringParam } from "@/lib/search-param-readers";
import { AuthLayout } from "@/modules/auth/components/auth-layout";
import { WorkspacePicker } from "@/modules/workspaces/components/workspace-picker";

export const Route = createFileRoute("/_app/workspaces/")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { deactivated?: string; restored?: string } => {
    const deactivated = readStringParam(search.deactivated);
    const restored = readStringParam(search.restored);
    return {
      ...(deactivated ? { deactivated } : {}),
      ...(restored ? { restored } : {}),
    };
  },
  component: WorkspacesIndexRoute,
});

function WorkspacesIndexRoute() {
  const { authenticatedApp } = Route.useRouteContext();
  const search = Route.useSearch();

  return (
    <AuthLayout>
      <WorkspacePicker
        memberships={authenticatedApp.memberships}
        deactivatedSlug={search.deactivated}
        restoredSlug={search.restored}
      />
    </AuthLayout>
  );
}
