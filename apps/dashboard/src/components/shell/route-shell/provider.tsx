import { useLocation, useMatches } from "@tanstack/react-router";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from "react";
import { resolveRouteShell } from "@/components/shell/route-shell/resolver";
import {
  emptyRouteShellSlotState,
  filterRouteShellSlots,
  reduceRouteShellSlots,
  resolveSlotScopeKey,
} from "@/components/shell/route-shell/slots";
import type {
  ResolvedRouteShell,
  RouteShellSlotName,
  RouteShellSlotState,
} from "@/components/shell/route-shell/types";

type RouteShellContextValue = {
  routeShell: ResolvedRouteShell;
  setSlot: (
    slot: RouteShellSlotName,
    ownerId: string,
    node: ReactNode | null,
  ) => void;
  slots: RouteShellSlotState;
};

const RouteShellContext = createContext<RouteShellContextValue | null>(null);

/** Provides resolved route shell state plus component-owned volatile action slots. */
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
  const location = useLocation();
  // Scope slots by the deepest route id (stable across optional path params), not
  // the href — otherwise navigating within a single mounted page (e.g. items
  // `/items` ↔ `/items/$itemId`) would reset that page's own topbar slots.
  const scopeKey = resolveSlotScopeKey(matches, location.href);
  const routeShell = useMemo(() => resolveRouteShell(matches), [matches]);
  const [storedSlots, dispatch] = useReducer(
    reduceRouteShellSlots,
    undefined,
    emptyRouteShellSlotState,
  );
  const slots = useMemo(
    () => filterRouteShellSlots(storedSlots, scopeKey),
    [scopeKey, storedSlots],
  );

  useEffect(() => {
    dispatch({ type: "reset" });
  }, [scopeKey]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.title = routeShell.documentTitle;
  }, [routeShell.documentTitle]);

  const setSlot = useCallback(
    (slot: RouteShellSlotName, ownerId: string, node: ReactNode | null) => {
      if (node === null) {
        dispatch({ type: "clear", ownerId, slot, scopeKey });
        return;
      }
      dispatch({ type: "set", ownerId, slot, node, scopeKey });
    },
    [scopeKey],
  );

  const value = useMemo(
    () => ({ routeShell, setSlot, slots }),
    [routeShell, setSlot, slots],
  );

  return (
    <RouteShellContext.Provider value={value}>
      {children}
    </RouteShellContext.Provider>
  );
};

/** Returns resolved route shell state and current volatile slot content. */
export const useRouteShell = (): RouteShellContextValue => {
  const value = useContext(RouteShellContext);
  if (!value) {
    throw new Error("useRouteShell must be used within RouteShellProvider");
  }
  return value;
};
