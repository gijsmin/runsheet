/**
 * Desktop link surface — Tiptap BubbleMenu backend. Wraps the shared
 * {@link LinkBubbleContent} in {@link EditorBubbleChrome}. Visibility is the
 * editor selection (an active link mark) or the explicit create-link flow.
 *
 * BubbleMenu props are kept STABLE (module-const options, useCallback shouldShow,
 * const pluginKey/updateDelay) so the component never re-dispatches an
 * `updateOptions` transaction — which, with a transaction listener, loops. The
 * only deliberate transaction is the create-flow `setMeta(pluginKey, "show")`,
 * documented below.
 */
import { useTranslation } from "@runsheet/i18n";
import { isSafeHref } from "@runsheet/validation";
import { type Editor, useEditorState } from "@tiptap/react";
import { BubbleMenu, type BubbleMenuProps } from "@tiptap/react/menus";
import { useCallback, useEffect, useRef, useState } from "react";
import { normalizeLinkHref } from "../../lib/safe-url";
import { LinkBubbleContent } from "./content/link-bubble-content";
import { EditorBubbleChrome } from "./editor-bubble-chrome";

const LINK_PLUGIN_KEY = "template-editor-link-bubble";

// Stable Floating-UI options. `inline` handles wrapped/multi-line links;
// placement/offset mirror the previous link bubble.
const LINK_BUBBLE_OPTIONS = {
  placement: "bottom-start",
  offset: 8,
  flip: { padding: 8 },
  shift: { padding: 8 },
  inline: true,
} satisfies NonNullable<BubbleMenuProps["options"]>;

export type TextSurfaceBubbleProps = {
  editor: Editor;
  /** The toolbar requested a new link on the current text selection. */
  createOpen: boolean;
  onCloseCreate: () => void;
  disabled: boolean;
};

export const TextSurfaceBubble = ({
  editor,
  createOpen,
  onCloseCreate,
  disabled,
}: TextSurfaceBubbleProps) => {
  const t = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);
  const linkEditingRef = useRef(false);
  const createOpenRef = useRef(createOpen);
  createOpenRef.current = createOpen;
  const rangeRef = useRef<{ from: number; to: number }>({ from: 0, to: 0 });
  const inputRef = useRef<HTMLInputElement>(null);

  // Re-render only on link/selection changes (not every transaction).
  const state = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({
      active: instance.isActive("link"),
      currentHref: instance.isActive("link")
        ? String(instance.getAttributes("link").href ?? "")
        : "",
      from: instance.state.selection.from,
      to: instance.state.selection.to,
    }),
  });

  // Track the active link / selection range. It stays put while the URL input
  // has focus (no editor transactions fire), so apply/remove target the
  // original range even though DOM focus left the editor.
  useEffect(() => {
    rangeRef.current = { from: state.from, to: state.to };
  }, [state.from, state.to]);

  // Reset the draft when a create flow starts or the active link changes.
  useEffect(() => {
    setDraft(null);
  }, [createOpen, state.currentHref]);

  // Create flow: force-show the bubble and focus the input. A React state flip
  // dispatches no editor transaction, so `shouldShow` alone would not re-run —
  // this `setMeta` is the deliberate, documented trigger.
  useEffect(() => {
    if (!createOpen) return;
    editor.view.dispatch(editor.state.tr.setMeta(LINK_PLUGIN_KEY, "show"));
    const raf = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(raf);
  }, [createOpen, editor]);

  // Stable: reads live state + refs, so the BubbleMenu plugin is not re-created.
  const shouldShow = useCallback(
    () =>
      editor.isEditable &&
      (editor.isActive("link") ||
        createOpenRef.current ||
        linkEditingRef.current),
    [editor],
  );

  const value = draft ?? state.currentHref;
  const isValid = value.trim() === "" || normalizeLinkHref(value) !== null;

  const finishEditing = useCallback(() => {
    setDraft(null);
    linkEditingRef.current = false;
    if (createOpenRef.current) onCloseCreate();
    editor.chain().focus().run();
  }, [editor, onCloseCreate]);

  const apply = () => {
    const next = normalizeLinkHref(value);
    if (!next) return; // invalid: keep the bubble open; content shows the error
    // Restore the stored range AFTER focus: DOM focus moved into the input, so
    // chain().focus() can reset the live selection — this re-targets the original
    // link/text range before extending the mark and applying.
    editor
      .chain()
      .focus()
      .setTextSelection(rangeRef.current)
      .extendMarkRange("link")
      .setLink({ href: next })
      .run();
    finishEditing();
  };

  const remove = () => {
    editor
      .chain()
      .focus()
      .setTextSelection(rangeRef.current)
      .extendMarkRange("link")
      .unsetLink()
      .run();
    finishEditing();
  };

  const open = () => {
    // Re-check safety at the action layer, not just via the disabled Open button.
    if (isSafeHref(state.currentHref)) {
      window.open(state.currentHref, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <BubbleMenu
      editor={editor}
      pluginKey={LINK_PLUGIN_KEY}
      updateDelay={0}
      options={LINK_BUBBLE_OPTIONS}
      shouldShow={shouldShow}
    >
      <EditorBubbleChrome ariaLabel={t("templates.editor.link.menu")}>
        <LinkBubbleContent
          variant="bubble"
          inputRef={inputRef}
          value={value}
          isValid={isValid}
          isCreateMode={!state.active}
          canOpen={isSafeHref(state.currentHref)}
          disabled={disabled}
          autoFocus={createOpen && !state.active}
          onChange={setDraft}
          onApply={apply}
          onRemove={remove}
          onOpen={open}
          onCancel={finishEditing}
          onInputFocus={() => {
            linkEditingRef.current = true;
          }}
          onInputBlur={() => {
            linkEditingRef.current = false;
          }}
        />
      </EditorBubbleChrome>
    </BubbleMenu>
  );
};
