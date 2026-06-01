import { PendingState } from "@runsheet/ui/components/feedback/pending-state";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { RouteErrorState } from "@/components/routing/route-error-state";
import { RouteNotFoundState } from "@/components/routing/route-not-found-state";
import { requireAuthenticatedRoute } from "@/lib/auth-route-guards";
import { AccountDialog } from "@/modules/account/components/account-dialog";
import {
  type AccountDialogSearch,
  accountDialogSearchSchema,
} from "@/modules/account/lib/account-dialog-search";

export const Route = createFileRoute("/_app")({
  beforeLoad: ({ context, location }) =>
    requireAuthenticatedRoute({ context, location }),
  validateSearch: (search: Record<string, unknown>): AccountDialogSearch =>
    accountDialogSearchSchema.parse(search),
  pendingComponent: () => <PendingState fullScreen />,
  errorComponent: () => <RouteErrorState fullScreen />,
  notFoundComponent: () => <RouteNotFoundState fullScreen />,
  component: DashboardLayoutRoute,
});

function DashboardLayoutRoute() {
  return (
    <>
      <Outlet />
      <AccountDialog />
    </>
  );
}
