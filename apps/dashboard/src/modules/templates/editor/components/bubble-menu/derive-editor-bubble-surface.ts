/**
 * Pure surface derivation — Layer A. No React, no DOM, no Tiptap instance. Takes
 * a primitive snapshot + options and returns the single active surface or null.
 * The "one menu at a time" guarantee lives here, as an explicit precedence
 * ladder, so it is exhaustively unit-testable.
 */
import type {
  EditorBubbleDeriveOptions,
  EditorBubbleSurface,
  EditorBubbleSurfaceSnapshot,
} from "./types";

/**
 * Stable, deterministic identity for a surface. Used to (a) suppress a dismissed
 * surface only while the *same* one is active, and (b) key React so intra-surface
 * changes don't remount. Empty string represents "no surface".
 */
export const getEditorBubbleSurfaceIdentity = (
  surface: EditorBubbleSurface | null,
): string => {
  if (surface === null) return "";
  if (surface.type === "link") return `link:${surface.from}-${surface.to}`;
  return `${surface.type}:${surface.pos}`;
};

/**
 * Surface-independent suppression: drag-reordering or an open configure modal
 * hides every editing surface. Read-only is intentionally NOT a suppressor here
 * — the coordinator keeps block surfaces visible with disabled controls, and the
 * link surface self-suppresses on `editor.isEditable`.
 */
export const isEditorBubbleSuppressed = (
  options: EditorBubbleDeriveOptions,
): boolean => options.dragging === true || options.configureOpen === true;

const computeCandidate = (
  snapshot: EditorBubbleSurfaceSnapshot,
  options: EditorBubbleDeriveOptions,
): EditorBubbleSurface | null => {
  const {
    linkActive,
    linkHref,
    selectionFrom,
    selectionTo,
    configurableKind,
    configurablePos,
  } = snapshot;

  // 2. Link — the most specific surface; beats a configurable block so a link
  //    inside a callout/conditional shows only the link menu.
  if (linkActive || options.createLink === true) {
    return {
      type: "link",
      anchor: { kind: "textRange", from: selectionFrom, to: selectionTo },
      from: selectionFrom,
      to: selectionTo,
      href: linkActive ? linkHref : "",
      isNew: !linkActive && options.createLink === true,
    };
  }

  if (configurableKind === null || configurablePos === null) return null;

  // 3. Variable, 4. Image — specific node surfaces beat the generic block.
  if (configurableKind === "variable") {
    return {
      type: "variable",
      anchor: { kind: "node", pos: configurablePos },
      pos: configurablePos,
    };
  }
  if (configurableKind === "image") {
    return {
      type: "image",
      anchor: { kind: "node", pos: configurablePos },
      pos: configurablePos,
    };
  }

  // 5. Generic configurable/selectable block (callout, button, divider, …).
  return {
    type: "block",
    anchor: { kind: "node", pos: configurablePos },
    pos: configurablePos,
    kind: configurableKind,
  };
};

/**
 * Derive the active bubble surface. Precedence (highest first):
 *   1. suppressed (dragging / configure open) → null
 *   2. link  (active mark or explicit create-link)
 *   3. variable  (selected variable atom)
 *   4. image  (selected image node)
 *   5. block  (any other configurable/selectable block)
 *   6. null
 * A dismissed identity matching the resolved candidate also yields null.
 *
 * Hard invariant: plain typing — a paragraph/heading cursor with no
 * link/variable/image/block target — returns null (no menu on normal editing).
 */
export const deriveEditorBubbleSurface = (
  snapshot: EditorBubbleSurfaceSnapshot,
  options: EditorBubbleDeriveOptions = {},
): EditorBubbleSurface | null => {
  if (isEditorBubbleSuppressed(options)) return null;

  const candidate = computeCandidate(snapshot, options);
  if (candidate === null) return null;

  if (
    options.dismissedIdentity != null &&
    options.dismissedIdentity === getEditorBubbleSurfaceIdentity(candidate)
  ) {
    return null;
  }

  return candidate;
};
