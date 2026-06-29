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
import { Placeholder, UndoRedo } from "@tiptap/extensions";
import { type Editor, useEditor } from "@tiptap/react";
import { useRef } from "react";
import {
  docToSectionContent,
  sectionContentToDoc,
} from "../../lib/section-prosemirror";
import { SectionVariableNode } from "./section-variable-node";

/**
 * Builds the per-section Tiptap instance — the ONLY place Tiptap runs. Its schema
 * is exactly the section-body allow-list (paragraph / heading / lists + bold /
 * italic / underline / link + variable). No whole-document block nodes, no
 * drag/drop plugins. It serializes back to strict TemplateDocument blocks on
 * every change (`onChange`); raw Tiptap JSON is never persisted.
 */
export const useSectionEditor = (options: {
  content: BlockNode[];
  placeholder?: string | undefined;
  onChange: (content: BlockNode[]) => void;
}): Editor | null => {
  // Read callbacks/initial content through a ref so the editor is created once.
  const initial = useRef(options.content);
  const onChangeRef = useRef(options.onChange);
  onChangeRef.current = options.onChange;

  return useEditor(
    {
      immediatelyRender: false,
      autofocus: "end",
      editorProps: {
        attributes: {
          role: "textbox",
          "aria-multiline": "true",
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
        ListItem,
        // Persist only `href` (the strict link mark rejects target/rel/class).
        Link.extend({
          addAttributes() {
            return { href: { default: null } };
          },
        }).configure({ openOnClick: false, autolink: false }),
        UndoRedo,
        Placeholder.configure({ placeholder: options.placeholder ?? "" }),
        SectionVariableNode,
      ],
      content: sectionContentToDoc(initial.current),
      onUpdate: ({ editor }) => {
        onChangeRef.current(docToSectionContent(editor.getJSON()));
      },
    },
    [],
  );
};
