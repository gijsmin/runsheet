import { PendingState } from "@runsheet/ui/components/feedback/pending-state";
import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorState } from "@/components/routing/route-error-state";
import { InvitationAcceptance } from "@/modules/invite/components/invitation-acceptance";

export const Route = createFileRoute("/_auth/invite/$token")({
  pendingComponent: () => <PendingState />,
  errorComponent: () => <RouteErrorState />,
  component: InviteRoute,
});

function InviteRoute() {
  const { token } = Route.useParams();
  return <InvitationAcceptance token={token} />;
}
