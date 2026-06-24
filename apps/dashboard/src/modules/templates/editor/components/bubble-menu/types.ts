/**
 * Phase 2 foundation types for the dashboard-local editor bubble-menu system.
 *
 * Pure type model — no React, DOM, or Tiptap imports. The three runtime
 * concerns stay separate: surface *derivation* (pure, consumes a primitive
 * snapshot), anchor *resolution* (DOM/Tiptap lookup), and *positioning*
 * (Floating UI). These types are the contract between them.
 */

/** The kind of contextual surface the editor can present. */
export type EditorBubbleSurfaceType = "link" | "variable" | "image" | "block";

/** Floating-UI placement subset the bubble surfaces use. */
export type EditorBubblePlacement = "top-start" | "bottom-start";

/**
 * Where a surface anchors. Positions only — never a DOM node — so a surface can
 * be re-resolved each render and never holds a stale element. `anchors.ts` turns
 * these into Floating-UI references lazily at render time.
 */
export type EditorBubbleAnchor =
  | { kind: "textRange"; from: number; to: number }
  | { kind: "node"; pos: number };

/** The active contextual surface (discriminated by `type`), or null when none. */
export type EditorBubbleSurface =
  | {
      type: "link";
      anchor: EditorBubbleAnchor;
      from: number;
      to: number;
      href: string;
      /** True for the explicit create-link flow (no existing mark yet). */
      isNew: boolean;
    }
  | { type: "variable"; anchor: EditorBubbleAnchor; pos: number }
  | { type: "image"; anchor: EditorBubbleAnchor; pos: number }
  | { type: "block"; anchor: EditorBubbleAnchor; pos: number; kind: string };

/**
 * Primitive-only snapshot of the editor selection that pure derivation consumes.
 * Built by the editor boundary (`use-editor-bubble-surface`) — it contains NO
 * DOM nodes, NO Tiptap instance, NO attrs objects, so derivation stays pure and
 * cheap and React only re-renders when one of these primitives changes.
 */
export type EditorBubbleSurfaceSnapshot = {
  /** A link mark is active at the current selection. */
  linkActive: boolean;
  /** Current link href (empty string when no link is active). */
  linkHref: string;
  /** Selection range — drives link/text anchoring. */
  selectionFrom: number;
  selectionTo: number;
  /**
   * The configurable selection's node kind, already classified by the boundary
   * (via `isConfigurableSelection`). null for plain text / non-configurable
   * selections. `variable`/`image` appear here too — they are node selections;
   * derivation routes them to their specific surfaces ahead of the generic one.
   */
  configurableKind: string | null;
  /** Document position of the configurable selection (null when none). */
  configurablePos: number | null;
};

/**
 * Inputs that gate or override derivation independent of the selection snapshot.
 */
export type EditorBubbleDeriveOptions = {
  /** A block is being drag-reordered — suppress all surfaces. */
  dragging?: boolean;
  /** A configure Dialog/Sheet is open — suppress all surfaces. */
  configureOpen?: boolean;
  /** Editor is read-only — suppress editing surfaces. */
  readOnly?: boolean;
  /** Identity the user dismissed; suppresses only the matching identity. */
  dismissedIdentity?: string | null;
  /** Explicit create-link flow is active (forces a link surface on text). */
  createLink?: boolean;
};

/** Sticky per-identity dismissal state for the coordinator (used in Phase 3+). */
export type EditorBubbleDismissState = { identity: string | null };
