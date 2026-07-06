import { useTranslation } from "@runsheet/i18n";
import type { BlockNode } from "@runsheet/validation";
import Bold from "@tiptap/extension-bold";
import Document from "@tiptap/extension-document";
import Heading from "@tiptap/extension-heading";
import Italic from "@tiptap/extension-italic";
import Link from "@tiptap/extension-link";
import { BulletList, ListItem, OrderedList } from "@tiptap/extension-list";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import Underline from "@tiptap/extension-underline";
import { Placeholder, TrailingNode, UndoRedo } from "@tiptap/extensions";
import { type Editor, useEditor } from "@tiptap/react";
import { useRef } from "react";
import type {
  TemplateMediaPreview,
  TemplateUploadHandler,
} from "../../core/editor-state";
import {
  docToSectionContent,
  sectionContentToDoc,
} from "../../lib/section-prosemirror";
import type { VariableScopeGroup } from "../../registries/template-variable-catalog";
import { SectionCalloutNode } from "./section-callout-node";
import { SectionDividerNode } from "./section-divider-node";
import { SectionFileDownloadNode } from "./section-file-download-node";
import { SectionImageNode } from "./section-image-node";
import { SectionVariableNode } from "./section-variable-node";

const SectionListItem = ListItem.extend({
  content: "paragraph (heading|bulletList|orderedList)*",
});

/**
 * Builds the per-section Tiptap instance — the ONLY place Tiptap runs. Its schema
 * is exactly the section-body allow-list (paragraph / heading / lists / callout
 * + bold / italic / underline / link + variable). No whole-document block nodes,
 * no drag/drop plugins. It serializes back to strict TemplateDocument blocks on
 * every change (`onChange`); raw Tiptap JSON is never persisted.
 */
export const useSectionEditor = (options: {
  content: BlockNode[];
  placeholder?: string | undefined;
  ariaLabel: string;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  resolveMediaFile?:
    | ((fileId: string) => TemplateMediaPreview | undefined)
    | undefined;
  uploadHandler?: TemplateUploadHandler | undefined;
  variableCatalog: VariableScopeGroup[];
  onChange: (content: BlockNode[]) => void;
  /** Called with a variable atom's document position when its pill is clicked, so
   *  the section body can open + anchor the swap catalog (the node view re-mounts
   *  on such a click, so it can't own the popover itself). */
  onVariableMouseDown?: (pos: number) => void;
}): Editor | null => {
  const t = useTranslation();
  // Read callbacks/initial content through a ref so the editor is created once
  // while the image resolver/uploader always read the latest props.
  const initial = useRef(options.content);
  const onChangeRef = useRef(options.onChange);
  onChangeRef.current = options.onChange;
  const resolveRef = useRef(options.resolveImageUrl);
  resolveRef.current = options.resolveImageUrl;
  const resolveMediaRef = useRef(options.resolveMediaFile);
  resolveMediaRef.current = options.resolveMediaFile;
  const uploadRef = useRef(options.uploadHandler);
  uploadRef.current = options.uploadHandler;
  // Snapshot the catalog at creation — it's stable per template type (the editor
  // remounts when the type changes), and the variable node reads it via options.
  const catalogRef = useRef(options.variableCatalog);
  const onVariableMouseDownRef = useRef(options.onVariableMouseDown);
  onVariableMouseDownRef.current = options.onVariableMouseDown;

  return useEditor(
    {
      immediatelyRender: false,
      autofocus: "end",
      editorProps: {
        attributes: {
          role: "textbox",
          "aria-multiline": "true",
          "aria-label": options.ariaLabel,
          class: "outline-none",
        },
      },
      extensions: [
        Document,
        Paragraph,
        Text,
        Heading.configure({ levels: [2, 3] }),
        Bold,
        Italic,
        Underline,
        BulletList,
        OrderedList,
        SectionListItem,
        SectionCalloutNode,
        SectionDividerNode,
        // Persist only `href` (the strict link mark rejects target/rel/class).
        Link.extend({
          addAttributes() {
            return { href: { default: null } };
          },
        }).configure({ openOnClick: false, autolink: false }),
        UndoRedo,
        // Always keep a trailing paragraph so there's a caret target after an
        // atom (e.g. an embedded image at the end of a section).
        TrailingNode,
        Placeholder.configure({ placeholder: options.placeholder ?? "" }),
        SectionVariableNode.configure({
          variableCatalog: catalogRef.current,
          onPillMouseDown: (pos) => onVariableMouseDownRef.current?.(pos),
        }),
        SectionImageNode.configure({
          resolveImageUrl: (fileId) => resolveRef.current?.(fileId),
          uploadHandler: (file) =>
            uploadRef.current?.(file) ?? Promise.resolve(undefined),
          labels: {
            menu: t("templates.editor.image.menu"),
            replace: t("templates.editor.image.replace"),
            remove: t("templates.editor.image.remove"),
            alignLeft: t("templates.editor.image.alignLeft"),
            alignCenter: t("templates.editor.image.alignCenter"),
            alignRight: t("templates.editor.image.alignRight"),
            sizeNormal: t("templates.editor.image.sizeNormal"),
            sizeFull: t("templates.editor.image.sizeFull"),
            sizeBleed: t("templates.editor.image.sizeBleed"),
            resize: t("templates.editor.image.resize"),
          },
        }),
        SectionFileDownloadNode.configure({
          resolveMediaFile: (fileId) => resolveMediaRef.current?.(fileId),
          uploadHandler: (file) =>
            uploadRef.current?.(file) ?? Promise.resolve(undefined),
          labels: {
            menu: t("templates.editor.file.menu"),
            replace: t("templates.editor.file.replace"),
            remove: t("templates.editor.file.remove"),
          },
        }),
      ],
      content: sectionContentToDoc(initial.current),
      onUpdate: ({ editor }) => {
        onChangeRef.current(docToSectionContent(editor.getJSON()));
      },
    },
    [],
  );
};
