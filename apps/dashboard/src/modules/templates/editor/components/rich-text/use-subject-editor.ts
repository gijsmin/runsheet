import Document from "@tiptap/extension-document";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { Placeholder } from "@tiptap/extensions";
import { type Editor, useEditor } from "@tiptap/react";
import { useRef } from "react";
import {
  editorDocToSubject,
  subjectToEditorDoc,
} from "../../lib/subject-variables";
import {
  resolveVariableLabel,
  type VariableScopeGroup,
} from "../../registries/template-variable-catalog";
import { SectionVariableNode } from "./section-variable-node";

// The subject is a single line: a document of exactly one paragraph, with the
// line-break keys suppressed so Enter can't split it or add a second paragraph.
const SubjectDocument = Document.extend({
  content: "paragraph",
  addKeyboardShortcuts() {
    const swallow = () => true;
    return { Enter: swallow, "Mod-Enter": swallow, "Shift-Enter": swallow };
  },
});

/**
 * Single-line Tiptap instance for the email subject — a confined editor whose
 * schema is just text + the inline `variable` atom inside one paragraph. It is
 * always editable, renders the variable pills (reusing the section's variable
 * node, with catalog-resolved labels), and serializes to/from the persisted
 * `{{ scope.key }}` string on every change. Created once; the form's subject
 * string mirrors it via `onChange`, so the editor stays the source of truth and
 * external value pushes (which would fight the caret) never happen.
 */
export const useSubjectEditor = (options: {
  initialSubject: string;
  placeholder: string;
  ariaLabel: string;
  variableCatalog: VariableScopeGroup[];
  onChange: (subject: string) => void;
}): Editor | null => {
  // Read the initial value + callback through refs so the editor is created once
  // while `onChange` always points at the latest form setter.
  const initial = useRef(options.initialSubject);
  const onChangeRef = useRef(options.onChange);
  onChangeRef.current = options.onChange;
  // Snapshot the catalog at creation — it's stable per template type (the editor
  // remounts when the type changes), and the variable node reads it via options.
  const catalogRef = useRef(options.variableCatalog);

  return useEditor(
    {
      immediatelyRender: false,
      editorProps: {
        attributes: {
          role: "textbox",
          "aria-multiline": "false",
          "aria-label": options.ariaLabel,
          class: "outline-none",
        },
        // The subject is single-line: collapse any newlines from pasted text.
        transformPastedText: (text) => text.replace(/\s*\n+\s*/g, " "),
      },
      extensions: [
        SubjectDocument,
        Paragraph,
        Text,
        Placeholder.configure({ placeholder: options.placeholder }),
        SectionVariableNode.configure({
          variableCatalog: catalogRef.current,
          resolveLabel: (scope, key) =>
            resolveVariableLabel(catalogRef.current, scope, key) ?? "",
        }),
      ],
      content: subjectToEditorDoc(initial.current),
      onUpdate: ({ editor }) => {
        onChangeRef.current(editorDocToSubject(editor.getJSON()));
      },
    },
    [],
  );
};
