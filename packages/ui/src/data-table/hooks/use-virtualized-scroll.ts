import { type RefObject, useCallback, useLayoutEffect, useState } from "react";

/**
 * Resolves the scroll element + scroll margin a virtualized DataTable feeds to
 * TanStack Virtual.
 *
 * Why this exists (the virtualization bug it fixes): the virtualizer only
 * attaches its rect/offset observers inside `_willUpdate`, which the React
 * adapter runs in a layout effect on every *render*. If the scroll element is
 * read through a plain ref, it is `null` on first render; when the element later
 * mounts there is no re-render, so `_willUpdate` never re-reads it, the rect
 * stays unmeasured, the computed range is empty, and the table renders every
 * row forever. Making the resolved element a piece of STATE forces a re-render
 * the moment it attaches, so the observers attach and windowing starts.
 *
 * Internal mode: the table owns the scroll node, so we hand back a callback ref
 * that sets state directly when the node mounts/unmounts.
 *
 * External mode: the consumer owns the scroll node (passed as `externalRef`),
 * so we cannot attach a callback ref to it. A layout effect (which runs after
 * the consumer's element has committed in the same tree) reads the ref and
 * syncs it into state; a one-shot rAF re-checks in case the element commits in a
 * later paint.
 *
 * `scrollMargin` is the rowgroup's offset from the top of the scroll element's
 * content. A header row renders above the virtualized rowgroup inside the scroll
 * element, so without this offset TanStack's range math is shifted. It is
 * remeasured whenever the scroll element or `resultSetKey` changes.
 */
export const useVirtualizedScroll = ({
  externalRef,
  resultSetKey,
}: {
  externalRef: RefObject<HTMLElement | null> | undefined;
  resultSetKey: string;
}): {
  /** Callback ref for the internally-managed scroll element (internal mode). */
  internalScrollRef: (node: HTMLElement | null) => void;
  /** Callback ref for the virtualized rowgroup (drives `scrollMargin`). */
  rowGroupRef: (node: HTMLElement | null) => void;
  /** The resolved scroll element, or null when none has mounted yet. */
  scrollElement: HTMLElement | null;
  /** Offset of the rowgroup from the top of the scroll element's content. */
  scrollMargin: number;
} => {
  const [scrollElement, setScrollElement] = useState<HTMLElement | null>(null);
  const [rowGroupElement, setRowGroupElement] = useState<HTMLElement | null>(
    null,
  );
  const [scrollMargin, setScrollMargin] = useState(0);

  // Internal mode: set state directly from the callback ref. A callback ref runs
  // on attach/detach, so state tracks the node without an extra effect.
  const internalScrollRef = useCallback((node: HTMLElement | null) => {
    setScrollElement(node);
  }, []);

  const rowGroupRef = useCallback((node: HTMLElement | null) => {
    setRowGroupElement(node);
  }, []);

  // External mode: the consumer owns the scroll node. Sync its ref into state
  // after commit; a single rAF retry covers an element that mounts a paint
  // later. Cleared when no external ref is used so internal mode wins.
  useLayoutEffect(() => {
    if (!externalRef) return;
    let frame = 0;
    const sync = () => {
      setScrollElement(externalRef.current);
    };
    sync();
    if (!externalRef.current && typeof requestAnimationFrame === "function") {
      frame = requestAnimationFrame(sync);
    }
    return () => {
      if (frame) cancelAnimationFrame(frame);
    };
  }, [externalRef]);

  // Measure the rowgroup's offset from the scroll element's content top so the
  // virtualizer accounts for the header rendered above it. Recomputed when the
  // scroll element, the rowgroup, or the result set changes.
  useLayoutEffect(() => {
    if (!scrollElement || !rowGroupElement) {
      setScrollMargin(0);
      return;
    }
    const scrollRect = scrollElement.getBoundingClientRect();
    const rowGroupRect = rowGroupElement.getBoundingClientRect();
    const margin = rowGroupRect.top - scrollRect.top + scrollElement.scrollTop;
    setScrollMargin(Math.max(0, Math.round(margin)));
  }, [scrollElement, rowGroupElement, resultSetKey]);

  return { internalScrollRef, rowGroupRef, scrollElement, scrollMargin };
};
