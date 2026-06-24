/**
 * Anchor resolution — Layer B (DOM/Tiptap lookup only). Pure functions that turn
 * a document position/range into a Floating-UI reference (a real element or a
 * virtual element). No React state, no persisted attrs, no `editor.getJSON()`,
 * no validation. Positions are resolved lazily each render, so a surface never
 * holds a stale DOM node. All resolvers return null safely (never throw) when
 * the view is unavailable or a position is stale.
 */
import type { Editor } from "@tiptap/react";

/** A Floating-UI reference: a real element or a virtual (rect-providing) one. */
export type FloatingReference =
  | Element
  | {
      getBoundingClientRect: () => DOMRect;
      getClientRects?: () => DOMRectList;
      contextElement?: Element;
    };

const isViewReady = (editor: Editor | null): editor is Editor =>
  editor != null &&
  !editor.isDestroyed &&
  editor.view?.dom?.isConnected === true;

const elementFromDomAtPos = (editor: Editor, pos: number): Element | null => {
  const { node } = editor.view.domAtPos(pos);
  return node.nodeType === Node.TEXT_NODE
    ? node.parentElement
    : (node as Element | null);
};

/**
 * Virtual anchor over a text/range selection. Backs link/text surfaces and
 * exposes `getClientRects` so wrapped/multi-line ranges can use the Floating UI
 * `inline()` middleware. A collapsed range (`from === to`) yields a caret rect.
 */
export const resolveTextRangeAnchor = (
  editor: Editor | null,
  from: number,
  to: number,
): FloatingReference | null => {
  if (!isViewReady(editor)) return null;
  try {
    const lo = Math.min(from, to);
    const hi = Math.max(from, to);
    const start = editor.view.domAtPos(lo);
    const end = editor.view.domAtPos(hi);
    const range = document.createRange();
    range.setStart(start.node, start.offset);
    range.setEnd(end.node, end.offset);
    return {
      getBoundingClientRect: () => range.getBoundingClientRect(),
      getClientRects: () => range.getClientRects(),
    };
  } catch {
    return null;
  }
};

/**
 * Link anchor: prefer the actual `<a>` element under `from`, falling back to a
 * text-range virtual anchor when the element can't be resolved.
 */
export const resolveLinkAnchor = (
  editor: Editor | null,
  from: number,
  to: number,
): FloatingReference | null => {
  if (!isViewReady(editor)) return null;
  try {
    const anchor = elementFromDomAtPos(editor, from)?.closest("a");
    if (anchor) return anchor;
  } catch {
    // fall through to the text-range virtual anchor
  }
  return resolveTextRangeAnchor(editor, from, to);
};

/** Selected node / atom anchor via `nodeDOM(pos)`. */
export const resolveNodeAnchor = (
  editor: Editor | null,
  pos: number,
): HTMLElement | null => {
  if (!isViewReady(editor)) return null;
  try {
    const dom = editor.view.nodeDOM(pos);
    return dom instanceof HTMLElement ? dom : null;
  } catch {
    return null;
  }
};

/** Image node anchor — same lookup as a node anchor; named for call-site clarity. */
export const resolveImageAnchor = (
  editor: Editor | null,
  pos: number,
): HTMLElement | null => resolveNodeAnchor(editor, pos);

/**
 * Inline variable atom anchor: prefer the `nodeDOM` wrapper when it is the
 * `[data-variable]` pill, otherwise fall back to a `domAtPos` + closest lookup.
 */
export const resolveVariableAnchor = (
  editor: Editor | null,
  pos: number,
): HTMLElement | null => {
  const direct = resolveNodeAnchor(editor, pos);
  if (direct?.matches("[data-variable]")) return direct;
  const inner = direct?.querySelector("[data-variable]");
  if (inner instanceof HTMLElement) return inner;
  if (isViewReady(editor)) {
    try {
      const closest = elementFromDomAtPos(editor, pos)?.closest(
        "[data-variable]",
      );
      if (closest instanceof HTMLElement) return closest;
    } catch {
      // ignore — best effort
    }
  }
  return direct;
};

/** Dispatch an `EditorBubbleAnchor` to the matching resolver. */
export const resolveAnchor = (
  editor: Editor | null,
  anchor:
    | { kind: "textRange"; from: number; to: number }
    | { kind: "node"; pos: number },
): FloatingReference | null =>
  anchor.kind === "textRange"
    ? resolveTextRangeAnchor(editor, anchor.from, anchor.to)
    : resolveNodeAnchor(editor, anchor.pos);
