import { useEffect, useRef } from "react";
import { createDebouncer, type Debouncer } from "./debounce";

/**
 * React wrapper around {@link createDebouncer}. Returns a stable debouncer whose
 * invocation always runs the LATEST `callback` (no stale closures — the callback
 * is read from a ref) and that flushes any pending call on unmount, so a value
 * the user changed right before the component closes is still persisted.
 *
 * `delay` is read once when the debouncer is created (constant per mount).
 */
export const useDebouncedCallback = <A extends unknown[]>(
  callback: (...args: A) => void,
  delay: number,
): Debouncer<A> => {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  const debouncerRef = useRef<Debouncer<A> | null>(null);
  if (debouncerRef.current === null) {
    debouncerRef.current = createDebouncer<A>(
      (...args) => callbackRef.current(...args),
      delay,
    );
  }

  // Flush pending work on unmount so closing the popover persists the last change.
  useEffect(() => {
    const debouncer = debouncerRef.current;
    return () => debouncer?.flush();
  }, []);

  return debouncerRef.current;
};
