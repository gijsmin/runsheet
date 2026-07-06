import { useTranslation } from "@runsheet/i18n";
import { PendingState } from "@runsheet/ui/components/feedback/pending-state";
import { RouterProvider } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Toaster } from "sonner";
import { Providers } from "@/app/providers";
import { createAppRouter } from "@/app/router";
import { RouteErrorState } from "@/components/routing/route-error-state";
import { getSafeAppErrorMessageKey } from "@/lib/app-error";
import { ensureCsrfBootstrap } from "@/lib/csrf";
import {
  resetUrqlClient,
  setAuthLostHandler,
  urqlClient,
} from "@/lib/urql-client";
import { useAppBootstrap } from "@/modules/auth/api/use-app-bootstrap";
import type { AppBootstrapState } from "@/modules/auth/lib/app-bootstrap-state";
import {
  getAuthBoundaryKey,
  shouldResetAuthBoundary,
} from "@/modules/auth/lib/auth-boundary";
import {
  AUTH_SESSION_LOST_EVENT,
  AUTH_SESSION_RESTORED_EVENT,
} from "@/modules/auth/lib/auth-session-events";

/** Top-level dashboard component: providers tree wrapping the router. */
export const App = () => {
  const [client, setClient] = useState(() => urqlClient);
  const [csrfReady, setCsrfReady] = useState(false);

  const resetDashboardClient = useCallback(() => {
    setClient(resetUrqlClient());
  }, []);

  useEffect(() => {
    let active = true;

    void ensureCsrfBootstrap().finally(() => {
      if (active) setCsrfReady(true);
    });

    return () => {
      active = false;
    };
  }, []);

  if (!csrfReady) {
    return <PendingState fullScreen />;
  }

  return (
    <Providers client={client}>
      <AppRouter resetDashboardClient={resetDashboardClient} />
    </Providers>
  );
};

const AppRouter = ({
  resetDashboardClient,
}: {
  resetDashboardClient: () => void;
}) => {
  const t = useTranslation();
  const [appRouter] = useState(() => createAppRouter());
  const [forceUnauthenticated, setForceUnauthenticated] = useState(false);
  const forceUnauthenticatedRef = useRef(forceUnauthenticated);
  const { state, refetch } = useAppBootstrap();
  const routeState: AppBootstrapState = forceUnauthenticated
    ? { status: "unauthenticated" }
    : state;
  const authBoundaryKey = getAuthBoundaryKey(routeState);
  const previousAuthBoundaryKey = useRef(authBoundaryKey);

  const resetSessionBoundary = useCallback(() => {
    resetDashboardClient();
    void appRouter.invalidate();
  }, [appRouter, resetDashboardClient]);

  const markSessionLost = useCallback(() => {
    if (forceUnauthenticatedRef.current) return;
    forceUnauthenticatedRef.current = true;
    setForceUnauthenticated(true);
    resetSessionBoundary();
  }, [resetSessionBoundary]);

  const markSessionRestored = useCallback(() => {
    forceUnauthenticatedRef.current = false;
    setForceUnauthenticated(false);
    void appRouter.invalidate();
  }, [appRouter]);

  useEffect(() => {
    forceUnauthenticatedRef.current = forceUnauthenticated;
  }, [forceUnauthenticated]);

  useEffect(() => {
    if (state.status !== "authenticated") return undefined;
    return setAuthLostHandler(markSessionLost);
  }, [state.status, markSessionLost]);

  useEffect(() => {
    window.addEventListener(AUTH_SESSION_LOST_EVENT, markSessionLost);
    return () =>
      window.removeEventListener(AUTH_SESSION_LOST_EVENT, markSessionLost);
  }, [markSessionLost]);

  useEffect(() => {
    window.addEventListener(AUTH_SESSION_RESTORED_EVENT, markSessionRestored);
    return () =>
      window.removeEventListener(
        AUTH_SESSION_RESTORED_EVENT,
        markSessionRestored,
      );
  }, [markSessionRestored]);

  useEffect(() => {
    if (authBoundaryKey !== null) {
      void appRouter.invalidate();
    }
  }, [appRouter, authBoundaryKey]);

  useEffect(() => {
    if (authBoundaryKey === null) return;
    if (
      shouldResetAuthBoundary(previousAuthBoundaryKey.current, authBoundaryKey)
    ) {
      resetSessionBoundary();
    }
    previousAuthBoundaryKey.current = authBoundaryKey;
  }, [authBoundaryKey, resetSessionBoundary]);

  if (routeState.status === "loading") {
    return <PendingState fullScreen />;
  }

  if (routeState.status === "error") {
    return (
      <RouteErrorState
        fullScreen
        message={t(getSafeAppErrorMessageKey(routeState.error))}
        onRetry={() => refetch({ requestPolicy: "network-only" })}
      />
    );
  }

  return (
    <>
      <RouterProvider
        router={appRouter}
        context={{ appBootstrap: routeState }}
      />
      <Toaster richColors position="top-right" />
    </>
  );
};
