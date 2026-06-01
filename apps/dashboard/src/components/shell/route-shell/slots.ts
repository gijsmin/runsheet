import type {
  RouteShellSlotAction,
  RouteShellSlotState,
} from "@/components/shell/route-shell/types";

/** Creates the empty route shell slot state. */
export const emptyRouteShellSlotState = (): RouteShellSlotState => ({
  primary: null,
  secondary: null,
});

/** Applies slot updates while ignoring stale cleanup from previously mounted owners. */
export const reduceRouteShellSlots = (
  state: RouteShellSlotState,
  action: RouteShellSlotAction,
): RouteShellSlotState => {
  switch (action.type) {
    case "set":
      return {
        ...state,
        [action.slot]: {
          ownerId: action.ownerId,
          node: action.node,
          scopeKey: action.scopeKey,
        },
      };
    case "clear": {
      const current = state[action.slot];
      if (current?.ownerId !== action.ownerId) return state;
      if (
        action.scopeKey !== undefined &&
        current.scopeKey !== action.scopeKey
      ) {
        return state;
      }
      return { ...state, [action.slot]: null };
    }
    case "reset":
      return emptyRouteShellSlotState();
  }
};

/** Hides slot content registered for a previous route scope. */
export const filterRouteShellSlots = (
  state: RouteShellSlotState,
  scopeKey: string,
): RouteShellSlotState => ({
  primary: state.primary?.scopeKey === scopeKey ? state.primary : null,
  secondary: state.secondary?.scopeKey === scopeKey ? state.secondary : null,
});

/**
 * Derives the slot scope key from the active route matches: the deepest match's
 * route id. Using the route id (template) rather than the resolved href keeps the
 * scope stable across optional path-param navigation within a single leaf route —
 * so a page that stays mounted across `/items` ↔ `/items/$itemId` keeps its
 * topbar slots instead of having them reset on every URL change. Falls back to
 * the href only when there is no match (never happens inside the app shell).
 */
export const resolveSlotScopeKey = (
  matches: readonly { routeId: string }[],
  fallbackHref: string,
): string => matches[matches.length - 1]?.routeId ?? fallbackHref;
