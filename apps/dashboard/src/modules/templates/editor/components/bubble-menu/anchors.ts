/**
 * Anchor resolution — Layer B (DOM/Tiptap lookup only). Pure functions that turn
 * a document position into a Floating-UI reference. No React state, no persisted
 * attrs, no `editor.getJSON()`, no validation. Positions are resolved lazily each
 * render, so a surface never holds a stale DOM node. The resolvers return null
 * safely (never throw) when the view is unavailable or a position is stale.
 *
 * Text/link surfaces don't use this layer — they ride Tiptap's own BubbleMenu
 * positioning. Only the node surfaces (block/variable/image) resolve anchors here.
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
