import type { Editor } from "@tiptap/core";

/**
 * Pure Tiptap-command helpers shared by the editor's block surfaces and
 * node-views, so the same selection/command chains aren't re-implemented per
 * component. No React, i18n, or rendering — just editor transactions.
 */

/** Deletes the inline variable token selected at `pos`. */
export const deleteVariableToken = (editor: Editor, pos: number): void => {
  editor.chain().focus().setNodeSelection(pos).deleteSelection().run();
};

/**
 * Selects the block at `pos` (when its position is known) and opens its
 * configuration surface — the in-canvas "Configure" affordance shared by the
 * conditional and dynamic block node-views.
 */
export const selectAndConfigure = (
  editor: Editor,
  pos: number | undefined,
  onConfigure: () => void,
): void => {
  if (typeof pos === "number") {
    editor.chain().focus().setNodeSelection(pos).run();
  }
  onConfigure();
};
