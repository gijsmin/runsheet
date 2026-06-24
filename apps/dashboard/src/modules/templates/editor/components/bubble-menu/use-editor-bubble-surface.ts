/**
 * Layer-A boundary hook: reads the editor selection into a primitive snapshot
 * via a `useEditorState` selector (so React re-renders only when the snapshot
 * changes — not on every cursor move), then runs the pure derivation.
 *
 * NOTE (Phase 2): defined as the documented A-layer boundary but intentionally
 * NOT wired into any consumer yet. The link/variable/image/block surfaces are
 * migrated onto it in Phase 3+. No existing behavior changes by adding this file
 * (nothing imports it).
 */
import { NodeSelection } from "@tiptap/pm/state";
import { type Editor, useEditorState } from "@tiptap/react";
import { useMemo } from "react";
import type { SelectedBlock } from "../../core/editor-state";
import { isConfigurableSelection } from "../../lib/block-classification";
import { deriveEditorBubbleSurface } from "./derive-editor-bubble-surface";
import type {
  EditorBubbleDeriveOptions,
  EditorBubbleSurface,
  EditorBubbleSurfaceSnapshot,
} from "./types";

// Mirror of core's private `deriveSelectedBlock`: classifies the selection so we
// can ask `isConfigurableSelection`. attrs are irrelevant to classification and
// to the primitive snapshot, so they are intentionally omitted (kept empty).
const classifySelection = (editor: Editor): SelectedBlock | null => {
  const { selection } = editor.state;
  if (selection instanceof NodeSelection) {
    return {
      kind: selection.node.type.name,
      pos: selection.from,
      attrs: {},
      selectionType: "node",
    };
  }
  const { $from } = selection;
  if ($from.depth === 0) return null;
  return {
    kind: $from.node(1).type.name,
    pos: $from.before(1),
    attrs: {},
    selectionType: "text",
  };
};

const buildSnapshot = (editor: Editor): EditorBubbleSurfaceSnapshot => {
  const { selection } = editor.state;
  const block = classifySelection(editor);
  const configurable = block && isConfigurableSelection(block) ? block : null;
  const linkActive = editor.isActive("link");
  return {
    linkActive,
    linkHref: linkActive ? String(editor.getAttributes("link").href ?? "") : "",
    selectionFrom: selection.from,
    selectionTo: selection.to,
    configurableKind: configurable?.kind ?? null,
    configurablePos: configurable?.pos ?? null,
  };
};

// Stable default so an omitted `options` doesn't churn the memo each render.
const EMPTY_OPTIONS: EditorBubbleDeriveOptions = {};

export const useEditorBubbleSurface = (
  editor: Editor,
  options: EditorBubbleDeriveOptions = EMPTY_OPTIONS,
): EditorBubbleSurface | null => {
  const snapshot = useEditorState({
    editor,
    selector: ({ editor: instance }) => buildSnapshot(instance),
  });

  // Pass `options` straight through (no rebuild — keeps exactOptionalPropertyTypes
  // satisfied) and recompute only when the snapshot or options identity changes.
  return useMemo(
    () =>
      snapshot == null ? null : deriveEditorBubbleSurface(snapshot, options),
    [snapshot, options],
  );
};
