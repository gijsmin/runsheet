import { DragHandle as GripHandle } from "@runsheet/ui/components/layout/reorderable-list";
import { DragHandle } from "@tiptap/extension-drag-handle-react";
import type { Editor } from "@tiptap/react";

/**
 * TEMPORARY — Slice 1 / Phase 1 drag-handle spike scaffold.
 *
 * Minimal wrapper around the official `@tiptap/extension-drag-handle-react`
 * component, rendering the `@runsheet/ui` grip in the document-card left gutter.
 * The Phase-1 spike verified the official handle reorders every block kind via
 * ProseMirror transactions (no `setContent`) with no `draggable:true` needed.
 *
 * This is NOT the production handle: no `locked` while a config surface is open,
 * no gutter-offset tuning, no keyboard move, no aria/i18n wiring, and the arrow
 * controls are intentionally left in place. Phase 2 replaces it.
 */
export const BlockDragHandle = ({ editor }: { editor: Editor }) => (
  <DragHandle
    editor={editor}
    computePositionConfig={{ placement: "left-start" }}
  >
    <GripHandle aria-label="Drag block (spike)" tabIndex={-1} />
  </DragHandle>
);
