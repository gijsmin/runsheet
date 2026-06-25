/**
 * Contextual-surface coordinator. The single place that decides which contextual
 * editor surface is shown — the link surface, a block/variable/image surface, or
 * nothing — and enforces "exactly one visible" with link-over-block precedence,
 * via the pure foundation derivation (`useEditorBubbleSurface` →
 * `deriveEditorBubbleSurface`). It owns only the sticky per-surface dismissal;
 * TemplateEditor stays focused on layout, the canvas, the properties panel, and
 * the config Dialog/Sheet.
 *
 * Every surface uses the bubble foundation: desktop link via TextSurfaceBubble,
 * mobile link via LinkEditSheet; desktop nodes via NodeSurfaceBubble +
 * (block / variable / image) content; mobile nodes via MobileSurfaceBar
 * (Configure opens the BlockConfigSurface bottom Sheet).
 */
import { useTranslation } from "@runsheet/i18n";
import type { TemplateType } from "@runsheet/validation";
import type { Editor } from "@tiptap/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  SelectedBlock,
  TemplateUploadHandler,
} from "../../core/editor-state";
import type { VariableScopeGroup } from "../../registries/template-variable-catalog";
import { resolveNodeAnchor, resolveVariableAnchor } from "./anchors";
import {
  BlockBubbleContent,
  blockBubbleAriaLabel,
} from "./content/block-bubble-content";
import { ImageBubbleContent } from "./content/image-bubble-content";
import { VariableBubbleContent } from "./content/variable-bubble-content";
import { getEditorBubbleSurfaceIdentity } from "./derive-editor-bubble-surface";
import { LinkEditSheet } from "./mobile/link-edit-sheet";
import { MobileSurfaceBar } from "./mobile/mobile-surface-bar";
import { NodeSurfaceBubble } from "./node-surface-bubble";
import { TextSurfaceBubble } from "./text-surface-bubble";
import { useEditorBubbleSurface } from "./use-editor-bubble-surface";

export type EditorContextualSurfacesProps = {
  editor: Editor;
  selected: SelectedBlock | null;
  templateType: TemplateType;
  variableCatalog: VariableScopeGroup[];
  /** Reuses the insert flow's upload path for the image "Replace" action. */
  uploadHandler: TemplateUploadHandler;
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
  uploadHandler,
  readOnly,
  isMobile,
  configureOpen,
  isDragging,
  linkCreateOpen,
  onCloseLinkCreate,
  onConfigure,
}: EditorContextualSurfacesProps) => {
  const t = useTranslation();
  const [dismissedIdentity, setDismissedIdentity] = useState<string | null>(
    null,
  );

  // The active surface from the pure foundation derivation (link / variable /
  // image / block / none). Read-only is NOT a suppression input — block surfaces
  // still show (with disabled controls); the link surface self-suppresses on
  // `editor.isEditable`. Drag/configure suppress block UI.
  const deriveOptions = useMemo(
    () => ({ dragging: isDragging, configureOpen, createLink: linkCreateOpen }),
    [isDragging, configureOpen, linkCreateOpen],
  );
  const candidate = useEditorBubbleSurface(editor, deriveOptions);
  const candidateIdentity = getEditorBubbleSurfaceIdentity(candidate);
  const candidateIdentityRef = useRef(candidateIdentity);
  candidateIdentityRef.current = candidateIdentity;

  // A dismissal sticks to its surface and is forgotten once the selection moves
  // to a different surface (re-selecting the original then re-opens it).
  useEffect(() => {
    if (dismissedIdentity !== null && candidateIdentity !== dismissedIdentity) {
      setDismissedIdentity(null);
    }
  }, [candidateIdentity, dismissedIdentity]);

  const surface = candidateIdentity === dismissedIdentity ? null : candidate;
  // Node surfaces (block/variable/image) show when active; link wins — when the
  // surface is a link the node bubble stays closed and TextSurfaceBubble shows.
  const showNode = surface !== null && surface.type !== "link";

  const dismissContext = useCallback(
    (reason?: string) => {
      setDismissedIdentity(candidateIdentityRef.current);
      // Escape returns focus to the editor; outside-press leaves focus where the
      // user clicked (e.g. the styles panel) so we don't yank it back.
      if (reason === "escape-key") editor.commands.focus();
    },
    [editor],
  );

  // Mobile bar close = explicit deselect: collapse to a text cursor just after
  // the block so the outline clears and the bar hides (selection becomes text).
  const deselectBlock = useCallback(() => {
    if (selected === null) return;
    const node = editor.state.doc.nodeAt(selected.pos);
    const after = selected.pos + (node?.nodeSize ?? 1);
    editor
      .chain()
      .focus()
      .setTextSelection(Math.min(after, editor.state.doc.content.size))
      .run();
  }, [editor, selected]);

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
        showNode && selected !== null ? (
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
          open={showNode}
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
              uploadHandler={uploadHandler}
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
