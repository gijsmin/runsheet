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

const RouteShellContext = createContext<ResolvedRouteShell | null>(null);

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

  return (
    <RouteShellContext.Provider value={routeShell}>
      {children}
    </RouteShellContext.Provider>
  );
};

/** Returns resolved route shell state. */
export const useRouteShell = (): ResolvedRouteShell => {
  const value = useContext(RouteShellContext);
  if (!value) {
    throw new Error("useRouteShell must be used within RouteShellProvider");
  }
  return value;
};
