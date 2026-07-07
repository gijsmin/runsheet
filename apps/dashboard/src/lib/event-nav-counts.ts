// Cross-subtree refresh signal for the event sidebar's guestlist attendee counts.
//
// The dashboard's persisted GraphQL operations never request `__typename`, so
// urql's document `cacheExchange` cannot invalidate/refetch by type — every
// refresh in the app is explicit. The sidebar (`EventNav`) renders in the layout
// subtree, separate from the attendee mutation sites in the content subtree, so a
// prop/context refetch can't reach it. Attendee create/remove/move broadcast here
// and the sidebar counts hook (`useEventNavGuestlists`) refetches from network.
//
// Intentionally minimal — a single-purpose signal, not a general event bus.
type Listener = () => void;

const listeners = new Set<Listener>();

/** Subscribe the sidebar counts query to stale broadcasts; returns an unsubscribe. */
export const subscribeEventNavCountsStale = (
  listener: Listener,
): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Broadcast that attendee counts changed so the event sidebar refetches. */
export const notifyEventNavCountsStale = (): void => {
  for (const listener of listeners) listener();
};
