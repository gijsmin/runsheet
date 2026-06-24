/**
 * Generic desktop node surface — the Phase 2 foundation backend for
 * selection-anchored node bubbles (block now; variable/image in Phase 5).
 * Positions against the node's DOM via Floating UI (`useFloatingNodeBubble` +
 * `resolveNodeAnchor`), renders the shared `EditorBubbleChrome` in a body portal,
 * and closes on Escape (returning focus to the editor). Visibility is
 * caller-driven (`open`); like the link bubble it never steals focus and adds no
 * outside-press dismissal, so it does not flicker closed.
 */
import type { Editor } from "@tiptap/react";
import { type ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";
import { type FloatingReference, resolveNodeAnchor } from "./anchors";
import { EditorBubbleChrome } from "./editor-bubble-chrome";
import type { EditorBubblePlacement } from "./types";
import { useFloatingNodeBubble } from "./use-floating-node-bubble";

export type NodeSurfaceBubbleProps = {
  editor: Editor;
  /** Document position of the selected node to anchor to. */
  pos: number;
  open: boolean;
  ariaLabel: string;
  placement?: EditorBubblePlacement;
  /** Anchor resolver override (e.g. resolveVariableAnchor for the inline pill);
   *  defaults to the selected node's DOM (resolveNodeAnchor). */
  resolveReference?: (editor: Editor, pos: number) => FloatingReference | null;
  /** Called when the surface should close; `reason` is the close reason. */
  onDismiss: (reason?: string) => void;
  children: ReactNode;
};

export const NodeSurfaceBubble = ({
  editor,
  pos,
  open,
  ariaLabel,
  placement = "top-start",
  resolveReference = resolveNodeAnchor,
  onDismiss,
  children,
}: NodeSurfaceBubbleProps) => {
  const reference = open ? resolveReference(editor, pos) : null;
  const { setFloating, floatingStyles } = useFloatingNodeBubble({
    open,
    reference,
    placement,
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDismiss("escape-key");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onDismiss]);

  if (!open || !reference) return null;

  return createPortal(
    <EditorBubbleChrome
      ref={setFloating}
      style={floatingStyles}
      className="z-50"
      ariaLabel={ariaLabel}
    >
      {children}
    </EditorBubbleChrome>,
    document.body,
  );
};
