import { useTranslation } from "@runsheet/i18n";
import { PendingState } from "@runsheet/ui/components/feedback/pending-state";
import {
  createFileRoute,
  Outlet,
  useLocation,
  useRouteContext,
} from "@tanstack/react-router";
import { RouteErrorState } from "@/components/routing/route-error-state";
import { RouteNotFoundState } from "@/components/routing/route-not-found-state";
import { getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  isAuthFormPath,
  redirectAuthenticatedAuthRoute,
} from "@/lib/auth-route-guards";
import { AuthLayout } from "@/modules/auth/components/auth-layout";

export const Route = createFileRoute("/_auth")({
  beforeLoad: redirectAuthenticatedAuthRoute,
  pendingComponent: AuthRoutePending,
  errorComponent: AuthRouteError,
  notFoundComponent: AuthRouteNotFound,
  component: AuthLayoutRoute,
});

function AuthLayoutRoute() {
  const t = useTranslation();
  const location = useLocation();
  const appBootstrap = useRouteContext({
    from: "/_auth",
    select: (context) => context.appBootstrap,
  });
  const shouldHideForRedirect =
    appBootstrap.status === "authenticated" &&
    isAuthFormPath(location.pathname);

  if (appBootstrap.status === "error") {
    return (
      <AuthLayout>
        <RouteErrorState
          message={t(getSafeAppErrorMessageKey(appBootstrap.error))}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      {appBootstrap.status === "loading" || shouldHideForRedirect ? (
        <PendingState />
      ) : (
        <Outlet />
      )}
    </AuthLayout>
  );
}

function AuthRoutePending() {
  return (
    <AuthLayout>
      <PendingState />
    </AuthLayout>
  );
}

function AuthRouteError() {
  return (
    <AuthLayout>
      <RouteErrorState />
    </AuthLayout>
  );
}

function AuthRouteNotFound() {
  return (
    <AuthLayout>
      <RouteNotFoundState />
    </AuthLayout>
  );
}
