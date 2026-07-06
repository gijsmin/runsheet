import { useTranslation } from "@runsheet/i18n";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import { cn } from "@runsheet/ui/lib/utils";
import { motion, useReducedMotion } from "@runsheet/ui/motion/react";
import type { BlockNode } from "@runsheet/validation";
import { type Editor, EditorContent } from "@tiptap/react";
import {
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import type {
  TemplateMediaPreview,
  TemplateUploadHandler,
} from "../../core/editor-state";
import { replaceInlineNode } from "../../lib/replace-inline-node";
import type { VariableScopeGroup } from "../../registries/template-variable-catalog";
import { VariablePicker } from "../variable-picker";
import {
  FLOATING_PANEL_CLASS,
  FLOATING_PICKER_PANEL_CLASS,
  FloatingPopover,
} from "./floating-popover";
import { InlineRichTextToolbar } from "./inline-rich-text-toolbar";
import { LinkEditorForm } from "./link-editor";
import { StaticRichText } from "./static-rich-text";
import { useSectionEditor } from "./use-section-editor";

// Prose typography for the active editor (colours come from dashboard tokens —
// the editor canvas is dashboard chrome, not a live template-colour preview).
const EDITOR_PROSE = cn(
  "text-sm text-[color:var(--tpl-text)] leading-6",
  "[&_.ProseMirror]:cursor-text [&_.ProseMirror]:outline-none [&_.ProseMirror]:min-h-[2rem]",
  "[&_.ProseMirror>*+*]:mt-2",
  "[&_h2]:font-semibold [&_h2]:text-base",
  "[&_h3]:font-semibold [&_h3]:text-sm",
  "[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5",
  "[&_a]:text-[color:var(--tpl-accent)] [&_a]:underline",
  "[&_div[data-divider]]:my-1 [&_div[data-divider]]:cursor-default [&_div[data-divider]]:py-2",
  "[&_div[data-divider]>hr]:border-0 [&_div[data-divider]>hr]:border-t [&_div[data-divider]>hr]:border-border-2",
  "[&_div[data-divider].ProseMirror-selectednode>hr]:border-[color:var(--tpl-accent)]",
  "[&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left [&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-text-4 [&_.is-editor-empty:first-child]:before:[content:attr(data-placeholder)]",
);

const ActiveBody = ({
  content,
  placeholder,
  variableCatalog,
  resolveImageUrl,
  resolveMediaFile,
  uploadHandler,
  onChange,
}: {
  content: BlockNode[];
  placeholder?: string | undefined;
  variableCatalog: VariableScopeGroup[];
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  resolveMediaFile?:
    | ((fileId: string) => TemplateMediaPreview | undefined)
    | undefined;
  uploadHandler?: TemplateUploadHandler | undefined;
  onChange: (content: BlockNode[]) => void;
}) => {
  const t = useTranslation();
  const isMobile = useIsMobile();
  const reduceMotion = useReducedMotion();
  const editorRef = useRef<Editor | null>(null);
  const variableFrameRef = useRef<number | null>(null);
  const [cardAnchor, setCardAnchor] = useState<HTMLElement | null>(null);
  const [linkAnchor, setLinkAnchor] = useState<HTMLElement | null>(null);
  const [variablePicker, setVariablePicker] = useState<{
    pos: number;
    anchor: HTMLElement;
  } | null>(null);
  const editor = useSectionEditor({
    content,
    placeholder,
    ariaLabel: t("templates.editor.canvas.label"),
    variableCatalog,
    resolveImageUrl,
    resolveMediaFile,
    uploadHandler,
    onChange,
    // The variable pill reports its click position; PM re-mounts the inline-atom
    // node view on that click, so the catalog lives HERE (stable) and is anchored
    // to the node's settled DOM on the next frame.
    onVariableMouseDown: (pos) => {
      if (variableFrameRef.current !== null) {
        cancelAnimationFrame(variableFrameRef.current);
      }
      variableFrameRef.current = requestAnimationFrame(() => {
        variableFrameRef.current = null;
        const dom = editorRef.current?.view.nodeDOM(pos);
        if (dom instanceof HTMLElement) setVariablePicker({ pos, anchor: dom });
      });
    },
  });
  editorRef.current = editor;
  useEffect(
    () => () => {
      if (variableFrameRef.current !== null) {
        cancelAnimationFrame(variableFrameRef.current);
        variableFrameRef.current = null;
      }
    },
    [],
  );
  // Resolve the toolbar's anchor (the active section's CARD) AFTER the editor's
  // view DOM is attached into that card. Resolving during render is too early: on
  // the activation render — and again on every deselect→reselect — the view DOM
  // isn't in the card yet, so `closest` misses it and the toolbar would stay
  // anchored to the content, sitting over the first line instead of above the card.
  useEffect(() => {
    const card = editor?.view.dom.closest("[data-block-card]");
    setCardAnchor(card instanceof HTMLElement ? card : null);
  }, [editor]);
  if (!editor)
    return (
      <StaticRichText
        content={content}
        resolveImageUrl={resolveImageUrl}
        resolveMediaFile={resolveMediaFile}
      />
    );
  // Float the desktop toolbar above the whole CARD (resolved by the effect above
  // once the editor DOM is attached), falling back to the content for the first
  // frame before that resolves.
  const toolbarAnchor = cardAnchor ?? editor.view.dom;
  // Clicking a rendered link selects its whole range and opens the in-place
  // link editor anchored to it (links don't navigate in the editor).
  const openLinkEditor = (event: ReactMouseEvent<HTMLDivElement>) => {
    const anchor = (event.target as HTMLElement).closest("a");
    if (!anchor) return;
    const pos = editor.view.posAtDOM(anchor, 0);
    editor
      .chain()
      .setTextSelection(pos + 1)
      .extendMarkRange("link")
      .run();
    setLinkAnchor(anchor);
  };
  const linkEditor = (
    <FloatingPopover
      anchor={linkAnchor}
      open={linkAnchor !== null}
      label={t("templates.editor.link.menu")}
      onOpenChange={(next) => {
        if (!next) setLinkAnchor(null);
      }}
      placement="bottom"
      trapFocus
    >
      <div className={FLOATING_PANEL_CLASS}>
        <LinkEditorForm
          editor={editor}
          mode="update"
          // openLinkEditor already selected the whole link range, so the form
          // acts on the editor's current selection — no snapshot to restore.
          selection={null}
          initialHref={String(editor.getAttributes("link").href ?? "")}
          onClose={() => setLinkAnchor(null)}
        />
      </div>
    </FloatingPopover>
  );
  // The variable swap catalog, owned by the body so a node-view re-mount can't
  // tear it down. `setNodeMarkup` at the reported position swaps the variable.
  const variablePopover =
    variablePicker !== null ? (
      <FloatingPopover
        anchor={variablePicker.anchor}
        open
        label={t("templates.editor.variablePicker.title")}
        onOpenChange={(next) => {
          if (!next) setVariablePicker(null);
        }}
        placement="top"
        trapFocus
      >
        <div className={FLOATING_PICKER_PANEL_CLASS}>
          <VariablePicker
            variableCatalog={variableCatalog}
            onSelect={(entry) => {
              editor
                .chain()
                .command(({ tr }) => {
                  tr.setNodeMarkup(variablePicker.pos, undefined, {
                    scope: entry.scope,
                    key: entry.key,
                  });
                  return true;
                })
                .run();
            }}
            onClose={() => setVariablePicker(null)}
          />
        </div>
      </FloatingPopover>
    ) : null;
  const editorContent = (
    // biome-ignore lint/a11y/noStaticElementInteractions: a thin wrapper that opens the in-place link editor when a rendered link is clicked; the same links are editable from the toolbar, so no keyboard-only path is lost.
    // biome-ignore lint/a11y/useKeyWithClickEvents: the click only opens an editor for an already-rendered link; keyboard users reach and edit links via the toolbar, so nothing is keyboard-inaccessible.
    <div onClick={openLinkEditor}>
      <EditorContent editor={editor} className={EDITOR_PROSE} />
    </div>
  );
  const toolbar = (
    <InlineRichTextToolbar
      editor={editor}
      variableCatalog={variableCatalog}
      uploadHandler={uploadHandler}
    />
  );
  if (isMobile) {
    // Mobile: the dark contextual toolbar is docked to the bottom of the
    // viewport (above the safe area), fading up when editing starts.
    return (
      <>
        {editorContent}
        <motion.div
          data-rich-text-toolbar=""
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="dark fixed inset-x-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)]"
        >
          <InlineRichTextToolbar
            editor={editor}
            variableCatalog={variableCatalog}
            uploadHandler={uploadHandler}
            docked
          />
        </motion.div>
        {linkEditor}
        {variablePopover}
      </>
    );
  }
  // Desktop: the dark toolbar hovers ABOVE the active section. It is anchored to
  // the editor content through the shared Floating-UI popover (portaled), so it
  // escapes the canvas `overflow` instead of being clipped — and FLIPS to below
  // when the section sits at the very top of the scroll area (no room above). It
  // fades in when a section becomes active; there is no global toolbar.
  return (
    <>
      {editorContent}
      <FloatingPopover
        anchor={toolbarAnchor}
        open
        label={t("templates.editor.toolbar.textFormatting")}
        placement="top-start"
      >
        <motion.div
          data-rich-text-toolbar=""
          initial={reduceMotion ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="dark w-max max-w-[calc(100vw-2rem)] rounded-md shadow-lg"
        >
          {toolbar}
        </motion.div>
      </FloatingPopover>
      {linkEditor}
      {variablePopover}
    </>
  );
};

/**
 * A section's body. Inactive sections render a static, read-only preview (no
 * Tiptap). The active (selected, editable) section mounts the single per-section
 * Tiptap instance with its inline toolbar — so Tiptap is confined to the block
 * being edited and there is no global toolbar.
 */
export const RichTextBody = ({
  content,
  active,
  readOnly,
  placeholder,
  variableCatalog,
  resolveImageUrl,
  resolveMediaFile,
  uploadHandler,
  onChange,
}: {
  content: BlockNode[];
  active: boolean;
  readOnly: boolean;
  placeholder?: string | undefined;
  variableCatalog: VariableScopeGroup[];
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  resolveMediaFile?:
    | ((fileId: string) => TemplateMediaPreview | undefined)
    | undefined;
  uploadHandler?: TemplateUploadHandler | undefined;
  onChange: (content: BlockNode[]) => void;
}) => {
  if (active && !readOnly) {
    return (
      <ActiveBody
        content={content}
        placeholder={placeholder}
        variableCatalog={variableCatalog}
        resolveImageUrl={resolveImageUrl}
        resolveMediaFile={resolveMediaFile}
        uploadHandler={uploadHandler}
        onChange={onChange}
      />
    );
  }
  // An idle but editable section: make the variable pills single-click editable
  // (swap in place via the block document, no Tiptap editor mounted), so a
  // variable can be edited without first selecting the section.
  return (
    <StaticRichText
      content={content}
      resolveImageUrl={resolveImageUrl}
      resolveMediaFile={resolveMediaFile}
      variableCatalog={readOnly ? undefined : variableCatalog}
      onEditVariable={
        readOnly
          ? undefined
          : (node, attrs) =>
              onChange(replaceInlineNode(content, node, { ...node, attrs }))
      }
    />
  );
};
