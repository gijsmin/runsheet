/**
 * Tiny dependency-free debouncer. Coalesces rapid `call(...)`s into a single
 * invocation with the LAST args, fired `delay` ms after the final call. Pure
 * (no React) so it is unit-testable with fake timers; {@link useDebouncedCallback}
 * is the React wrapper.
 */
export type Debouncer<A extends unknown[]> = {
  /** Schedule (or reschedule) an invocation with these args. */
  call: (...args: A) => void;
  /** Invoke any pending call immediately and clear the timer. */
  flush: () => void;
  /** Drop any pending call without invoking it. */
  cancel: () => void;
  /** Whether a call is currently scheduled. */
  isPending: () => boolean;
};

export const createDebouncer = <A extends unknown[]>(
  fn: (...args: A) => void,
  delay: number,
): Debouncer<A> => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: A | null = null;

  const flush = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (pending !== null) {
      const args = pending;
      pending = null;
      fn(...args);
    }
  };

  return {
    call: (...args: A): void => {
      pending = args;
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(flush, delay);
    },
    flush,
    cancel: (): void => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      pending = null;
    },
    isPending: (): boolean => timer !== null,
  };
};
