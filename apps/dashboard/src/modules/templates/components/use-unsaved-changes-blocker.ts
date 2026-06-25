import { useBlocker } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";

/**
 * Unsaved-changes guard for the template editor. `dirty` state drives the
 * `beforeunload` listener (which needs a re-render to attach); the ref is read
 * synchronously by the blocker so a save-then-navigate hop sees the cleared value
 * immediately rather than the stale render value. Returns `setDirty` (writes both
 * the state and the ref) plus the router blocker.
 */
export const useUnsavedChangesBlocker = () => {
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  const setDirtyBoth = useCallback((next: boolean) => {
    dirtyRef.current = next;
    setDirty(next);
  }, []);
  const blocker = useBlocker({
    shouldBlockFn: () => dirtyRef.current,
    enableBeforeUnload: dirty,
    withResolver: true,
  });
  return { setDirty: setDirtyBoth, blocker };
};
