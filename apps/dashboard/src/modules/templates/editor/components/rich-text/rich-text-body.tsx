import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import { cn } from "@runsheet/ui/lib/utils";
import type { BlockNode } from "@runsheet/validation";
import { EditorContent } from "@tiptap/react";
import type { VariableScopeGroup } from "../../registries/template-variable-catalog";
import { InlineRichTextToolbar } from "./inline-rich-text-toolbar";
import { StaticRichText } from "./static-rich-text";
import { useSectionEditor } from "./use-section-editor";

// Prose typography for the active editor (colours come from dashboard tokens —
// the editor canvas is dashboard chrome, not a live template-colour preview).
const EDITOR_PROSE = cn(
  "text-sm text-text-1 leading-6",
  "[&_.ProseMirror]:outline-none [&_.ProseMirror]:min-h-[2rem]",
  "[&_.ProseMirror>*+*]:mt-2",
  "[&_h2]:font-semibold [&_h2]:text-base",
  "[&_h3]:font-semibold [&_h3]:text-sm",
  "[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5",
  "[&_a]:text-[color:var(--tpl-accent)] [&_a]:underline",
  "[&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left [&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-text-4 [&_.is-editor-empty:first-child]:before:[content:attr(data-placeholder)]",
);

const ActiveBody = ({
  content,
  placeholder,
  variableCatalog,
  onChange,
}: {
  content: BlockNode[];
  placeholder?: string | undefined;
  variableCatalog: VariableScopeGroup[];
  onChange: (content: BlockNode[]) => void;
}) => {
  const isMobile = useIsMobile();
  const editor = useSectionEditor({ content, placeholder, onChange });
  if (!editor) return <StaticRichText content={content} />;
  const toolbar = (
    <InlineRichTextToolbar editor={editor} variableCatalog={variableCatalog} />
  );
  return (
    <div className="relative space-y-2">
      {isMobile ? (
        // Mobile: a dark contextual bar docked (sticky) to the top of the block.
        <div className="dark sticky top-2 z-10 mb-1 max-w-full">{toolbar}</div>
      ) : (
        // Desktop: a dark floating bubble above the body (the `.dark` wrapper
        // flips the toolbar's tokens); the body is padded to clear it. It only
        // appears while a section is being edited — there is no global toolbar.
        <div className="dark absolute top-0 left-0 z-20 w-max max-w-full rounded-md shadow-lg">
          {toolbar}
        </div>
      )}
      <EditorContent
        editor={editor}
        className={cn(EDITOR_PROSE, isMobile ? undefined : "pt-11")}
      />
    </div>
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
  onChange,
}: {
  content: BlockNode[];
  active: boolean;
  readOnly: boolean;
  placeholder?: string | undefined;
  variableCatalog: VariableScopeGroup[];
  onChange: (content: BlockNode[]) => void;
}) => {
  if (active && !readOnly) {
    return (
      <ActiveBody
        content={content}
        placeholder={placeholder}
        variableCatalog={variableCatalog}
        onChange={onChange}
      />
    );
  }
  return <StaticRichText content={content} />;
};
