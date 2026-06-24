import Bold from "@tiptap/extension-bold";
import Document from "@tiptap/extension-document";
import Heading from "@tiptap/extension-heading";
import Italic from "@tiptap/extension-italic";
import Link from "@tiptap/extension-link";
import { BulletList, ListItem, OrderedList } from "@tiptap/extension-list";
import { NodeRange } from "@tiptap/extension-node-range";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import Underline from "@tiptap/extension-underline";
import {
  Dropcursor,
  Gapcursor,
  Placeholder,
  UndoRedo,
} from "@tiptap/extensions";
import { NodeSelection } from "@tiptap/pm/state";
import { type Editor, useEditor } from "@tiptap/react";
import { useEffect, useRef } from "react";
import { templateDocumentToTiptapDoc } from "../adapters/template-document-to-tiptap";
import { tiptapDocToTemplateDocument } from "../adapters/tiptap-to-template-document";
import { dynamicBlockNodes } from "../extensions/dynamic-placeholder-node";
import { staticBlockNodes } from "../extensions/static-block-nodes";
import { VariableNode } from "../extensions/variable-node";
import type { SelectedBlock, TemplateEditorCoreProps } from "./editor-state";

const deriveSelectedBlock = (editor: Editor): SelectedBlock | null => {
  const { selection } = editor.state;
  if (selection instanceof NodeSelection) {
    const node = selection.node;
    return {
      kind: node.type.name,
      pos: selection.from,
      attrs: { ...node.attrs },
      selectionType: "node",
    };
  }
  const { $from } = selection;
  if ($from.depth === 0) return null;
  const node = $from.node(1);
  return {
    kind: node.type.name,
    pos: $from.before(1),
    attrs: { ...node.attrs },
    selectionType: "text",
  };
};

/**
 * Builds the Tiptap editor with the minimal allow-listed extensions. The editor
 * is created once per mount (remount via `key` to load a different template);
 * callbacks are read through a ref to avoid stale closures.
 */
export const useTemplateEditor = (
  props: TemplateEditorCoreProps,
): Editor | null => {
  const callbacks = useRef(props);
  callbacks.current = props;

  const editor = useEditor(
    {
      editable: !props.readOnly,
      immediatelyRender: false,
      editorProps: {
        attributes: {
          role: "textbox",
          "aria-multiline": "true",
          "aria-label": props.placeholder ?? "Template content",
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
        // Persist only `href`: the default Link mark also stores target/rel/class
        // attrs, which the strict link-mark schema rejects — that emptied the
        // whole document on save (dropping image previews). Render-time target/rel
        // are the future renderer's concern, not the stored mark.
        Link.extend({
          addAttributes() {
            return { href: { default: null } };
          },
        }).configure({ openOnClick: false, autolink: false }),
        UndoRedo,
        // Required by the drag-handle plugin's NodeRangeSelection moves.
        NodeRange,
        // Drag reorder UX: Dropcursor draws the drop-position line; Gapcursor
        // provides valid drop/cursor positions at block boundaries (around the
        // atom blocks — buttons, divider, media, dynamic placeholders).
        // The dropcursor element renders at document-body level (outside the
        // canvas), so it must use a GLOBAL token — the template-scoped
        // `--tpl-*` vars don't resolve there.
        Dropcursor.configure({ width: 2, color: "var(--primary)" }),
        Gapcursor,
        Placeholder.configure({ placeholder: props.placeholder ?? "" }),
        VariableNode,
        ...staticBlockNodes,
        ...dynamicBlockNodes,
      ],
      content: templateDocumentToTiptapDoc(props.content),
      onUpdate: ({ editor: instance }) => {
        // Hand up a lazy getter, not a narrowed document: the narrow (getJSON +
        // stripNulls) runs only when a consumer calls it — on a debounced media
        // refresh or at save — never on every keystroke. Full validation also
        // runs at save.
        callbacks.current.onDocChange(() =>
          tiptapDocToTemplateDocument(instance.getJSON()),
        );
      },
      onSelectionUpdate: ({ editor: instance }) => {
        callbacks.current.onSelectionChange?.(deriveSelectedBlock(instance));
      },
    },
    [],
  );

  useEffect(() => {
    if (editor && editor.isEditable === props.readOnly) {
      editor.setEditable(!props.readOnly);
    }
  }, [editor, props.readOnly]);

  return editor;
};
