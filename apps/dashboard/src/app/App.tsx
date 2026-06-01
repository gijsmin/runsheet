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
import { clearLastWorkspaceSlug } from "@/lib/storage";
import {
  resetUrqlClient,
  setAuthLostHandler,
  urqlClient,
} from "@/lib/urql-client";
import {
  type AppBootstrapState,
  useAppBootstrap,
} from "@/modules/auth/api/use-app-bootstrap";
import {
  getAuthBoundaryKey,
  shouldResetAuthBoundary,
} from "@/modules/auth/lib/auth-boundary";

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
  const { state, refetch } = useAppBootstrap();
  const authBoundaryKey = getAuthBoundaryKey(state);
  const previousAuthBoundaryKey = useRef(authBoundaryKey);

  const resetSessionBoundary = useCallback(() => {
    clearLastWorkspaceSlug();
    resetDashboardClient();
    void appRouter.invalidate();
  }, [appRouter, resetDashboardClient]);

  useEffect(() => {
    if (state.status !== "authenticated") return undefined;
    return setAuthLostHandler(resetSessionBoundary);
  }, [state.status, resetSessionBoundary]);

  useEffect(() => {
    if (authBoundaryKey === null) return;
    if (
      shouldResetAuthBoundary(previousAuthBoundaryKey.current, authBoundaryKey)
    ) {
      resetSessionBoundary();
    }
    previousAuthBoundaryKey.current = authBoundaryKey;
  }, [authBoundaryKey, resetSessionBoundary]);

  if (state.status === "loading") {
    return <PendingState fullScreen />;
  }

  if (state.status === "error") {
    return (
      <RouteErrorState
        fullScreen
        message={t(getSafeAppErrorMessageKey(state.error))}
        onRetry={() => refetch({ requestPolicy: "network-only" })}
      />
    );
  }

  return <ResolvedAppRouter appRouter={appRouter} state={state} />;
};

const ResolvedAppRouter = ({
  appRouter,
  state,
}: {
  appRouter: ReturnType<typeof createAppRouter>;
  state: Exclude<AppBootstrapState, { status: "loading" | "error" }>;
}) => {
  return (
    <>
      <RouterProvider router={appRouter} context={{ appBootstrap: state }} />
      <Toaster richColors position="top-right" />
    </>
  );
};
