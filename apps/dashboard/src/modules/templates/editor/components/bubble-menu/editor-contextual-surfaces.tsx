/**
 * Contextual-surface coordinator. The single place that decides which contextual
 * editor surface is shown — the link surface, a block surface, or nothing — and
 * enforces "exactly one visible" with link-over-block precedence. It owns the
 * block contextual open/dismiss lifecycle (`contextOpen`, the sticky-dismiss ref);
 * TemplateEditor stays focused on layout, the canvas, the properties panel, and
 * the config Dialog/Sheet.
 *
 * Every surface uses the bubble foundation: desktop link via TextSurfaceBubble,
 * mobile link via LinkEditSheet; desktop blocks via NodeSurfaceBubble +
 * (block / variable / image) content; mobile blocks via MobileSurfaceBar
 * (Configure opens the BlockConfigSurface bottom Sheet).
 */
import { useTranslation } from "@runsheet/i18n";
import type { TemplateType } from "@runsheet/validation";
import type { Editor } from "@tiptap/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SelectedBlock } from "../../core/editor-state";
import { isConfigurableSelection } from "../../lib/block-classification";
import type { VariableScopeGroup } from "../../registries/template-variable-catalog";
import { resolveNodeAnchor, resolveVariableAnchor } from "./anchors";
import {
  BlockBubbleContent,
  blockBubbleAriaLabel,
} from "./content/block-bubble-content";
import { ImageBubbleContent } from "./content/image-bubble-content";
import { VariableBubbleContent } from "./content/variable-bubble-content";
import { deriveContextualSurfaceMode } from "./contextual-surface-mode";
import { LinkEditSheet } from "./mobile/link-edit-sheet";
import { MobileSurfaceBar } from "./mobile/mobile-surface-bar";
import { NodeSurfaceBubble } from "./node-surface-bubble";
import { TextSurfaceBubble } from "./text-surface-bubble";

export type EditorContextualSurfacesProps = {
  editor: Editor;
  selected: SelectedBlock | null;
  templateType: TemplateType;
  variableCatalog: VariableScopeGroup[];
  readOnly: boolean;
  isMobile: boolean;
  /** A config Dialog/Sheet is open (suppresses block contextual UI). */
  configureOpen: boolean;
  /** A block is being drag-reordered (suppresses block contextual UI). */
  isDragging: boolean;
  /** The toolbar requested a new link on the current text selection. */
  linkCreateOpen: boolean;
  onCloseLinkCreate: () => void;
  /** Open the full block configuration surface (owned by TemplateEditor). */
  onConfigure: () => void;
};

export const EditorContextualSurfaces = ({
  editor,
  selected,
  templateType,
  variableCatalog,
  readOnly,
  isMobile,
  configureOpen,
  isDragging,
  linkCreateOpen,
  onCloseLinkCreate,
  onConfigure,
}: EditorContextualSurfacesProps) => {
  const t = useTranslation();
  const [contextOpen, setContextOpen] = useState(false);
  const lastConfigurablePosRef = useRef<number | null>(null);

  // Open the contextual block UI when the selection moves to a *new* configurable
  // block. For the same block it leaves `contextOpen` untouched, so a dismiss
  // sticks until another block is selected; plain text closes it.
  useEffect(() => {
    if (!isConfigurableSelection(selected)) {
      lastConfigurablePosRef.current = null;
      setContextOpen(false);
      return;
    }
    const pos = selected?.pos ?? null;
    if (pos !== lastConfigurablePosRef.current) {
      lastConfigurablePosRef.current = pos;
      setContextOpen(true);
    }
  }, [selected]);

  // Drag start hides the block UI (the handle re-selects the dragged node
  // mid-drag); after the drop the re-selection re-opens it for the new position.
  useEffect(() => {
    if (isDragging) setContextOpen(false);
  }, [isDragging]);

  const dismissContext = useCallback(
    (reason?: string) => {
      setContextOpen(false);
      // Escape returns focus to the editor; outside-press leaves focus where the
      // user clicked (e.g. the styles panel) so we don't yank it back.
      if (reason === "escape-key") editor.commands.focus();
    },
    [editor],
  );

  // Mobile bar close = explicit deselect: collapse to a text cursor just after
  // the block so the outline clears and the bar hides (effect sees plain text).
  const deselectBlock = useCallback(() => {
    setContextOpen(false);
    if (selected === null) return;
    const node = editor.state.doc.nodeAt(selected.pos);
    const after = selected.pos + (node?.nodeSize ?? 1);
    editor
      .chain()
      .focus()
      .setTextSelection(Math.min(after, editor.state.doc.content.size))
      .run();
  }, [editor, selected]);

  // Single decision: link wins over block; drag/configure suppress block UI.
  // `editor.isActive("link")` stays fresh via TemplateEditor's per-transaction
  // re-render (the `bumpOnTransaction` tick that also refreshes live attrs).
  const mode = deriveContextualSurfaceMode({
    linkActive: editor.isActive("link"),
    linkCreateOpen,
    blockContextOpen: contextOpen && selected !== null,
    suppressed: isDragging || configureOpen,
  });

  return (
    <>
      {isMobile ? (
        <LinkEditSheet
          editor={editor}
          createOpen={linkCreateOpen}
          onCloseCreate={onCloseLinkCreate}
          disabled={readOnly}
        />
      ) : (
        <TextSurfaceBubble
          editor={editor}
          createOpen={linkCreateOpen}
          onCloseCreate={onCloseLinkCreate}
          disabled={readOnly}
        />
      )}

      {isMobile ? (
        mode === "block" && selected !== null ? (
          <MobileSurfaceBar
            editor={editor}
            selected={selected}
            variableCatalog={variableCatalog}
            onConfigure={onConfigure}
            onDismiss={deselectBlock}
            disabled={readOnly}
          />
        ) : null
      ) : selected !== null ? (
        <NodeSurfaceBubble
          editor={editor}
          pos={selected.pos}
          open={mode === "block"}
          ariaLabel={blockBubbleAriaLabel(selected.kind, t)}
          resolveReference={
            selected.kind === "variable"
              ? resolveVariableAnchor
              : resolveNodeAnchor
          }
          onDismiss={dismissContext}
        >
          {selected.kind === "variable" ? (
            <VariableBubbleContent
              editor={editor}
              selected={selected}
              variableCatalog={variableCatalog}
              disabled={readOnly}
            />
          ) : selected.kind === "image" ? (
            <ImageBubbleContent
              editor={editor}
              selected={selected}
              templateType={templateType}
              disabled={readOnly}
            />
          ) : (
            <BlockBubbleContent
              editor={editor}
              selected={selected}
              templateType={templateType}
              onConfigure={onConfigure}
              disabled={readOnly}
            />
          )}
        </NodeSurfaceBubble>
      ) : null}
    </>
  );
};
