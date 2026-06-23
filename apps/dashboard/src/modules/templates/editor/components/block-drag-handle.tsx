import { useTranslation } from "@runsheet/i18n";
import { DragHandle as GripHandle } from "@runsheet/ui/components/layout/reorderable-list";
import { DragHandle } from "@tiptap/extension-drag-handle-react";
import type { Editor } from "@tiptap/react";

type BlockDragHandleProps = {
  editor: Editor;
  /** Fired when a drag begins, so the caller can suppress the selection popover. */
  onDragStart?: () => void;
  /** Fired when a drag ends (drop or cancel). */
  onDragEnd?: () => void;
};

/**
 * Desktop block-reorder handle: the official `@tiptap/extension-drag-handle-react`
 * positioned in the document-card left gutter, rendering the shared `@runsheet/ui`
 * grip. Visible only while hovering a block; dragging it reorders the block via a
 * ProseMirror transaction (no `setContent`). The drop-position line + valid
 * landing spots come from the editor's Dropcursor/Gapcursor extensions.
 *
 * Callers should NOT render this while a block config Dialog/Sheet is open (there
 * is no `locked` prop) and should gate it to desktop.
 */
export const BlockDragHandle = ({
  editor,
  onDragStart,
  onDragEnd,
}: BlockDragHandleProps) => {
  const t = useTranslation();
  return (
    <DragHandle
      editor={editor}
      // No floating-ui offset: the grip's hit area sits flush against the block's
      // left edge so the cursor never crosses dead space on the way to it (any
      // gap makes the plugin's mouseleave hide the handle before you reach it).
      // The grip icon is inset within the 24px button, so there's still visual
      // breathing room between the icon and the text.
      computePositionConfig={{ placement: "left-start" }}
      onElementDragStart={() => onDragStart?.()}
      onElementDragEnd={() => onDragEnd?.()}
    >
      {/* Pointer affordance only — keyboard reorder stays on the block controls
          (Move up / Move down) until the Phase 3 "More actions" menu lands. */}
      <GripHandle
        aria-label={t("templates.editor.block.dragHandle")}
        tabIndex={-1}
      />
    </DragHandle>
  );
};
