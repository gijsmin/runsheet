import { createFileRoute } from "@tanstack/react-router";
import { AuthLayout } from "@/modules/auth/components/auth-layout";
import { CreateWorkspaceForm } from "@/modules/workspaces/components/create-workspace-form";

export const Route = createFileRoute("/_app/workspaces/new")({
  component: WorkspacesNewRoute,
});

function WorkspacesNewRoute() {
  const { authenticatedApp } = Route.useRouteContext();

  return (
    <AuthLayout>
      <CreateWorkspaceForm
        hasWorkspaces={authenticatedApp.memberships.length > 0}
      />
    </AuthLayout>
  );
}
