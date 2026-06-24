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

/**
 * Reads the *live* attrs of the block/node at `pos`, falling back to `snapshot`
 * if the position no longer resolves. Prefer this over the `SelectedBlock.attrs`
 * snapshot in config controls: an in-place `updateAttributes` re-uses the same
 * node position, so ProseMirror's selection `eq` stays true and
 * `onSelectionUpdate` never re-fires to refresh the snapshot — leaving the
 * snapshot stale while the document already holds the new value.
 */
export const liveBlockAttrs = (
  editor: Editor,
  pos: number,
  snapshot: Record<string, unknown>,
): Record<string, unknown> => editor.state?.doc?.nodeAt(pos)?.attrs ?? snapshot;
