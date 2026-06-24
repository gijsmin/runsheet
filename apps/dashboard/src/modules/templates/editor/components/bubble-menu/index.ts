/**
 * Dashboard-local editor bubble-menu foundation (Phase 2). Public surface for
 * the four layers: types, pure derivation, anchor resolution, positioning, and
 * shared chrome. No consumers are wired yet (Phase 3+).
 */

export {
  type FloatingReference,
  resolveAnchor,
  resolveImageAnchor,
  resolveLinkAnchor,
  resolveNodeAnchor,
  resolveTextRangeAnchor,
  resolveVariableAnchor,
} from "./anchors";
export {
  BlockBubbleContent,
  type BlockBubbleContentProps,
  blockBubbleAriaLabel,
} from "./content/block-bubble-content";
export {
  ImageBubbleContent,
  type ImageBubbleContentProps,
} from "./content/image-bubble-content";
export {
  LinkBubbleContent,
  type LinkBubbleContentProps,
} from "./content/link-bubble-content";
export {
  VariableBubbleContent,
  type VariableBubbleContentProps,
} from "./content/variable-bubble-content";
export {
  type ContextualSurfaceMode,
  type ContextualSurfaceModeInput,
  deriveContextualSurfaceMode,
} from "./contextual-surface-mode";
export {
  deriveEditorBubbleSurface,
  getEditorBubbleSurfaceIdentity,
  isEditorBubbleSuppressed,
} from "./derive-editor-bubble-surface";
export {
  EditorBubbleChrome,
  type EditorBubbleChromeProps,
} from "./editor-bubble-chrome";
export {
  EditorContextualSurfaces,
  type EditorContextualSurfacesProps,
} from "./editor-contextual-surfaces";
export {
  LinkEditSheet,
  type LinkEditSheetProps,
} from "./mobile/link-edit-sheet";
export {
  MobileSurfaceBar,
  type MobileSurfaceBarProps,
} from "./mobile/mobile-surface-bar";
export {
  NodeSurfaceBubble,
  type NodeSurfaceBubbleProps,
} from "./node-surface-bubble";
export {
  TextSurfaceBubble,
  type TextSurfaceBubbleProps,
} from "./text-surface-bubble";
export type {
  EditorBubbleAnchor,
  EditorBubbleDeriveOptions,
  EditorBubbleDismissState,
  EditorBubblePlacement,
  EditorBubbleSurface,
  EditorBubbleSurfaceSnapshot,
  EditorBubbleSurfaceType,
} from "./types";
export { useEditorBubbleSurface } from "./use-editor-bubble-surface";
export {
  type UseFloatingNodeBubbleParams,
  useFloatingNodeBubble,
} from "./use-floating-node-bubble";
