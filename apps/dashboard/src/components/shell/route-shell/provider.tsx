import { useMatches } from "@tanstack/react-router";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
} from "react";
import { resolveRouteShell } from "@/components/shell/route-shell/resolver";
import type { ResolvedRouteShell } from "@/components/shell/route-shell/types";

type RouteShellContextValue = {
  routeShell: ResolvedRouteShell;
};

const RouteShellContext = createContext<RouteShellContextValue | null>(null);

/** Provides resolved route shell state. */
export const RouteShellProvider = ({ children }: { children: ReactNode }) => {
  const matches = useMatches({
    select: (routeMatches) =>
      routeMatches.map((match) => ({
        id: match.id,
        routeId: match.routeId,
        loaderData: match.loaderData,
        staticData: match.staticData,
        params: match.params,
      })),
  });
  const routeShell = useMemo(() => resolveRouteShell(matches), [matches]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.title = routeShell.documentTitle;
  }, [routeShell.documentTitle]);

  const value = useMemo(() => ({ routeShell }), [routeShell]);

  return (
    <RouteShellContext.Provider value={value}>
      {children}
    </RouteShellContext.Provider>
  );
};

/** Returns resolved route shell state. */
export const useRouteShell = (): RouteShellContextValue => {
  const value = useContext(RouteShellContext);
  if (!value) {
    throw new Error("useRouteShell must be used within RouteShellProvider");
  }
  return value;
};
