import { useEffect, useState } from "react";

/**
 * Holds the most recent "open" drawer route on screen for a short settle
 * window after navigating back to the list state, so the closing animation
 * has time to finish before the drawer unmounts. Returns the route while it
 * should still be rendered, or `null` once the settle window elapses.
 *
 * The drawer route shape is domain-specific (members vs. roles vs. future
 * surfaces), so the hook is generic over `T extends { kind: string }` and
 * the caller passes a stable `routeKey` to scope the effect deps.
 */
export const useStableDrawerRoute = <T extends { kind: string }>(
  drawerRoute: T,
  routeKey: string,
  closeDelayMs = 240,
): Exclude<T, { kind: "list" }> | null => {
  type Open = Exclude<T, { kind: "list" }>;
  const [stable, setStable] = useState<Open | null>(
    drawerRoute.kind === "list" ? null : (drawerRoute as Open),
  );

  useEffect(() => {
    if (drawerRoute.kind !== "list") {
      setStable(drawerRoute as Open);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setStable(null);
    }, closeDelayMs);

    return () => window.clearTimeout(timeoutId);
  }, [drawerRoute, routeKey, closeDelayMs]);

  return drawerRoute.kind === "list" ? stable : (drawerRoute as Open);
};

/**
 * Defers `open` by one animation frame so a CSS transition can apply the
 * opening class after the element mounts in its closed state. Returns the
 * deferred value; the caller passes it as the `open` prop on the drawer.
 */
export const useDeferredDrawerOpen = (open: boolean): boolean => {
  const [deferredOpen, setDeferredOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      setDeferredOpen(false);
      return;
    }

    setDeferredOpen(false);
    const frameId = window.requestAnimationFrame(() => {
      setDeferredOpen(true);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [open]);

  return deferredOpen;
};
