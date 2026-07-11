/**
 * Scoped invalidation bus for SQLite-backed queries. Writers emit the scopes
 * they touched after a committed transaction; useLocalQuery re-runs queries
 * subscribed to those scopes. Deliberately not SQLite change listeners —
 * per-statement callbacks would thrash during 100-row sync merges, while the
 * bus emits once per batch with screen-level granularity.
 */

export type InvalidationScope =
  | `attendees:${string}`
  | `events:${string}`
  | `conflicts:${string}`
  | "workspaces"
  | "outbox";

type Listener = () => void;

const listenersByScope = new Map<string, Set<Listener>>();

export const subscribeToScopes = (
  scopes: readonly InvalidationScope[],
  listener: Listener,
): (() => void) => {
  for (const scope of scopes) {
    let listeners = listenersByScope.get(scope);
    if (!listeners) {
      listeners = new Set();
      listenersByScope.set(scope, listeners);
    }
    listeners.add(listener);
  }
  return () => {
    for (const scope of scopes) {
      const listeners = listenersByScope.get(scope);
      listeners?.delete(listener);
      if (listeners && listeners.size === 0) listenersByScope.delete(scope);
    }
  };
};

export const emitInvalidation = (
  ...scopes: readonly InvalidationScope[]
): void => {
  const notified = new Set<Listener>();
  for (const scope of scopes) {
    const listeners = listenersByScope.get(scope);
    if (!listeners) continue;
    for (const listener of listeners) {
      if (!notified.has(listener)) {
        notified.add(listener);
        listener();
      }
    }
  }
};
