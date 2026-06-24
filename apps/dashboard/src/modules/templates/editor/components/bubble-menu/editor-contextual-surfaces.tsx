/**
 * Contextual-surface coordinator. The single place that decides which contextual
 * editor surface is shown — the link surface, the (legacy) block toolbar/bar, or
 * nothing — and enforces "exactly one visible" with link-over-block precedence.
 * It owns the block contextual open/dismiss lifecycle (`contextOpen`, the
 * sticky-dismiss ref, anchor resolution); TemplateEditor stays focused on layout,
 * the canvas, the properties panel, and the config Dialog/Sheet.
 *
 * Phase 3 cleanup: link surfaces use the bubble foundation (TextSurfaceBubble /
 * LinkEditSheet); block surfaces still use the legacy BlockFloatingToolbar /
 * BlockContextBar (they move onto the node bubble in Phase 4).
 */
import type { TemplateType } from "@runsheet/validation";
import type { Editor } from "@tiptap/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SelectedBlock } from "../../core/editor-state";
import { isConfigurableSelection } from "../../lib/block-classification";
import type { VariableScopeGroup } from "../../registries/template-variable-catalog";
import { BlockContextBar } from "../block-context-bar";
import { BlockFloatingToolbar } from "../block-floating-toolbar";
import { deriveContextualSurfaceMode } from "./contextual-surface-mode";
import { LinkEditSheet } from "./mobile/link-edit-sheet";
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
  const [contextOpen, setContextOpen] = useState(false);
  const lastConfigurablePosRef = useRef<number | null>(null);
  const selectedPos = selected?.pos ?? null;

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

  /** Resolves the selected block's DOM node so the toolbar can anchor to it. */
  const blockAnchor = useMemo(() => {
    if (selectedPos === null) return null;
    return (): Element | null => {
      const dom = editor.view.nodeDOM(selectedPos);
      return dom instanceof HTMLElement ? dom : null;
    };
  }, [editor, selectedPos]);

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
          <BlockContextBar
            editor={editor}
            selected={selected}
            variableCatalog={variableCatalog}
            onConfigure={onConfigure}
            onDismiss={deselectBlock}
            disabled={readOnly}
          />
        ) : null
      ) : selected !== null && blockAnchor !== null ? (
        <BlockFloatingToolbar
          editor={editor}
          selected={selected}
          templateType={templateType}
          open={mode === "block"}
          anchor={blockAnchor}
          variableCatalog={variableCatalog}
          onDismiss={dismissContext}
          onConfigure={onConfigure}
          disabled={readOnly}
        />
      ) : null}
    </>
  );
};
